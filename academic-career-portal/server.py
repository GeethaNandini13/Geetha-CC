#!/usr/bin/env python3
"""Academic & Career Portal - web server + code runner (used by the Cloud Computing project).

Standard library only. Run:  python server.py   then open http://localhost:8000

IMPORTANT: code is compiled and run on THIS computer with time / output limits
(plus memory limits on Linux and macOS). That is not a security sandbox. Only run
code you wrote or trust, and do not expose this server to a network. For
isolation, run the portal inside Docker (see README.md).
"""
import argparse
import json
import mimetypes
import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

WEB = Path(__file__).resolve().parent          # portal root: index.html, ds/, cc/
WINDOWS = os.name == "nt"
MAX_BODY = 300_000
MAX_OUTPUT = 100_000
COMPILE_TIMEOUT = 30
RUN_TIMEOUT = 10
SLOTS = threading.BoundedSemaphore(2)
ALLOWED_HOSTS = {"localhost", "127.0.0.1", "[::1]"}

for ext, kind in ((".js", "text/javascript"), (".mjs", "text/javascript"),
                  (".css", "text/css"), (".wasm", "application/wasm"),
                  (".ttf", "font/ttf"), (".otf", "font/otf")):
    mimetypes.add_type(kind, ext)


# --------------------------------------------------------------------------- tools
def find_tool(name):
    home = os.environ.get("JAVA_HOME")
    if home and name in ("java", "javac", "javap"):
        path = shutil.which(name, path=os.path.join(home, "bin"))
        if path:
            return path
    return shutil.which(name)


def toolchain():
    return {
        "python": bool(sys.executable),
        "java": all(find_tool(t) for t in ("java", "javac", "javap")),
        "c": bool(find_tool("gcc") or find_tool("clang")),
        "cpp": bool(find_tool("g++") or find_tool("clang++")),
    }


def child_env(workdir):
    """A minimal environment, so that programs cannot read your tokens or keys."""
    keep = ("PATH", "PATHEXT", "SYSTEMROOT", "SYSTEMDRIVE", "WINDIR", "COMSPEC",
            "JAVA_HOME", "LANG", "LC_ALL")
    env = {k: v for k, v in os.environ.items() if k.upper() in keep}
    env.update(HOME=workdir, USERPROFILE=workdir, TMP=workdir, TEMP=workdir,
               TMPDIR=workdir)
    return env


# ------------------------------------------------------------------------- process
def limits(cpu, memory):
    def apply():
        import resource
        for res, value in ((resource.RLIMIT_CPU, cpu),
                           (resource.RLIMIT_FSIZE, 20_000_000),
                           (resource.RLIMIT_CORE, 0),
                           (resource.RLIMIT_AS, memory)):
            if value is None:
                continue
            try:
                resource.setrlimit(res, (value, value))
            except (ValueError, OSError):
                pass
    return apply


def kill_tree(proc):
    try:
        if WINDOWS:
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                           capture_output=True)
        else:
            os.killpg(proc.pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError, OSError):
        pass


def execute(cmd, workdir, stdin, timeout, memory=None):
    """Run cmd; return (exit_code, stdout, stderr, limit_hit, milliseconds)."""
    base = Path(workdir)
    (base / "_in").write_bytes(stdin.encode("utf-8", "replace"))
    out_path, err_path = base / "_out", base / "_err"
    extra = {}
    if WINDOWS:
        extra["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        extra["start_new_session"] = True
        extra["preexec_fn"] = limits(int(timeout) + 2, memory)
    limit_hit = None
    started = time.monotonic()
    with open(base / "_in", "rb") as fin, open(out_path, "wb") as fout, open(err_path, "wb") as ferr:
        proc = subprocess.Popen(cmd, cwd=workdir, stdin=fin, stdout=fout, stderr=ferr,
                                env=child_env(workdir), **extra)
        while proc.poll() is None:
            if time.monotonic() - started > timeout:
                limit_hit = "time"
            elif out_path.stat().st_size + err_path.stat().st_size > MAX_OUTPUT:
                limit_hit = "output"
            if limit_hit:
                break
            time.sleep(0.02)
        kill_tree(proc)          # also removes anything the program left running
        proc.wait()
    elapsed = int((time.monotonic() - started) * 1000)

    def read(path):
        with open(path, "rb") as f:
            data = f.read(MAX_OUTPUT + 1)
        text = data[:MAX_OUTPUT].decode("utf-8", "replace").replace("\r\n", "\n")
        return text + ("\n...[output truncated]" if len(data) > MAX_OUTPUT else "")

    if not limit_hit and out_path.stat().st_size + err_path.stat().st_size > MAX_OUTPUT:
        limit_hit = "output"
    if not limit_hit and not WINDOWS and proc.returncode == -signal.SIGXCPU:
        limit_hit = "time"
    return proc.returncode, read(out_path), read(err_path), limit_hit, elapsed


# ---------------------------------------------------------------------------- java
JAVA_NOISE = re.compile(r'//[^\n]*|/\*.*?\*/|"""(?:\\.|[^\\])*?"""|"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'', re.S)


def java_file_name(source):
    """javac requires a public type to live in a file of the same name."""
    bare = JAVA_NOISE.sub(" ", source)
    depth, top = 0, []
    for ch in bare:                      # keep only top-level declarations
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            top.append(" ")
        elif depth == 0:
            top.append(ch)
    top = "".join(top)
    m = re.search(r"\bpublic\s+(?:(?:final|abstract|sealed|non-sealed|strictfp)\s+)*"
                  r"(?:class|interface|enum|record)\s+([^\s<({]+)", top)
    return (m.group(1) if m else "Main"), bool(m)


def java_main_class(outdir, workdir, preferred):
    names = sorted(str(p.relative_to(outdir).with_suffix("")).replace(os.sep, ".")
                   for p in Path(outdir).rglob("*.class"))
    if not names:
        return None
    code, out, _, _, _ = execute([find_tool("javap"), "-cp", str(outdir)] + names[:200],
                                 workdir, "", COMPILE_TIMEOUT)
    mains, current = [], None
    for line in out.splitlines():
        m = re.match(r"(?:[\w-]+ )*(?:class|interface) ([^\s<]+)", line)
        if m:
            current = m.group(1)
        elif current and re.search(r"public static .*\bvoid main\(java\.lang\.String(\[\]|\.\.\.)\)", line):
            mains.append(current)
    for name in mains:
        if name.split(".")[-1] == preferred:
            return name
    return mains[0] if mains else None


# ----------------------------------------------------------------------------- run
def result(status, stdout="", stderr="", compile_output="", exit_code=None, ms=0):
    return {"status": status, "stdout": stdout, "stderr": stderr,
            "compile_output": compile_output, "exit_code": exit_code, "time_ms": ms}


def run_code(language, code, stdin):
    if not toolchain().get(language):
        need = {"java": "a JDK (javac, java, javap)", "c": "GCC", "cpp": "G++"}.get(language, language)
        return result("unavailable", stderr=f"This computer does not have {need} on its PATH. "
                      "Install it, then restart server.py. See README.md.")
    with tempfile.TemporaryDirectory(prefix="ccrun_", ignore_cleanup_errors=True) as work:
        base = Path(work)
        memory = 1024 * 1024 * 1024
        notes = ""
        if language == "python":
            (base / "main.py").write_text(code, encoding="utf-8")
            cmd = [sys.executable, "-X", "utf8", "-B", "main.py"]
        elif language == "java":
            name, is_public = java_file_name(code)
            if not re.fullmatch(r"[A-Za-z_$\u0080-￿][\w$\u0080-￿]*", name):
                name = "Main"
            (base / f"{name}.java").write_text(code, encoding="utf-8")
            out = base / "out"
            rc, so, se, hit, ms = execute(
                [find_tool("javac"), "-J-Xmx512m", "-encoding", "UTF-8", "-d", "out", f"{name}.java"],
                work, "", COMPILE_TIMEOUT)
            if hit or rc != 0:
                return result("compile_error", compile_output=(so + se) or "Compilation timed out.", exit_code=rc, ms=ms)
            notes = so + se
            main = java_main_class(out, work, name)
            if not main:
                return result("compile_error", compile_output=notes +
                              "No 'public static void main(String[] args)' method was found.")
            memory = None        # the JVM reserves huge address space; -Xmx limits the heap
            cmd = [find_tool("java"), "-Xmx256m", "-Xss16m", "-Dfile.encoding=UTF-8",
                   "-Dstdout.encoding=UTF-8", "-Dstderr.encoding=UTF-8", "-cp", "out", main]
        else:
            source = "main.c" if language == "c" else "main.cpp"
            (base / source).write_text(code, encoding="utf-8")
            if language == "c":
                compiler, std = find_tool("gcc") or find_tool("clang"), "-std=gnu11"
            else:
                compiler, std = find_tool("g++") or find_tool("clang++"), "-std=gnu++17"
            exe = base / ("program.exe" if WINDOWS else "program")
            cmd = [compiler, std, "-O1", "-Wall", source, "-o", str(exe)]
            if WINDOWS:
                cmd.append("-static")
            if language == "c":
                cmd.append("-lm")
            rc, so, se, hit, ms = execute(cmd, work, "", COMPILE_TIMEOUT)
            if hit or rc != 0:
                return result("compile_error", compile_output=(so + se) or "Compilation timed out.", exit_code=rc, ms=ms)
            notes = so + se
            cmd = [str(exe)]

        rc, so, se, hit, ms = execute(cmd, work, stdin, RUN_TIMEOUT, memory)
        if hit == "time":
            return result("timeout", so, se + f"\nStopped: ran longer than {RUN_TIMEOUT} seconds.", notes, rc, ms)
        if hit == "output":
            return result("output_limit", so, se + "\nStopped: too much output.", notes, rc, ms)
        if rc != 0:
            if rc < 0:
                try:
                    se += f"\nProgram crashed ({signal.Signals(-rc).name})."
                except ValueError:
                    se += f"\nProgram crashed (signal {-rc})."
            status = "compile_error" if language == "python" and re.search(r"^(Syntax|Indentation|Tab)Error", se, re.M) else "runtime_error"
            return result(status, so, se, notes, rc, ms)
        return result("success", so, se, notes, rc, ms)


# ---------------------------------------------------------------------------- http
class Handler(SimpleHTTPRequestHandler):
    server_version = "CloudPortal"

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        if "/api/run" in self.path:
            super().log_message(fmt, *args)

    def send_head(self):
        name = self.path.split("?")[0].split("#")[0]
        if name.endswith((".py", ".bat", ".sh")) or name in ("/Dockerfile",) or name.startswith("/.") or "/." in name:
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)

    def reply(self, status, body):
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def host_ok(self):
        """Blocks DNS-rebinding pages from talking to the runner."""
        host = self.headers.get("Host", "")
        name = re.sub(r":\d+$", "", host).lower()
        return name in ALLOWED_HOSTS

    def do_GET(self):
        if not self.host_ok():
            return self.reply(403, {"error": "Host not allowed. Use http://localhost"})
        if self.path.split("?")[0] in ("/api/health", "/cc/api/health"):
            return self.reply(200, {"ok": True, "languages": toolchain()})
        super().do_GET()

    def do_POST(self):
        if self.path not in ("/api/run", "/cc/api/run"):
            return self.reply(404, {"error": "Not found"})
        origin = self.headers.get("Origin")
        # Other websites must never be able to run code on this computer.
        if (not self.host_ok()
                or self.headers.get("X-Portal") != "1"
                or (origin and origin.split("://")[-1] != self.headers.get("Host"))
                or self.headers.get_content_type() != "application/json"):
            return self.reply(403, {"error": "Request refused."})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= MAX_BODY:
                return self.reply(413, {"error": "Program or input is too large."})
            body = json.loads(self.rfile.read(length))
            language, code = body["language"], body["code"]
            stdin = body.get("stdin", "")
            if language not in ("java", "python", "c", "cpp") or not isinstance(code, str) \
                    or not isinstance(stdin, str):
                raise ValueError
        except (ValueError, KeyError, TypeError):
            return self.reply(400, {"error": "Bad request."})
        if not SLOTS.acquire(timeout=20):
            return self.reply(429, {"error": "The runner is busy. Try again in a moment."})
        try:
            self.reply(200, run_code(language, code, stdin))
        except Exception as exc:                       # report, do not die silently
            self.reply(500, {"error": f"Runner failed: {exc}"})
        finally:
            SLOTS.release()


def main():
    ap = argparse.ArgumentParser(description="Academic & Career Portal")
    ap.add_argument("--port", type=int, default=8000)
    ap.add_argument("--host", default="127.0.0.1", help="keep the default unless running inside Docker")
    args = ap.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), partial(Handler, directory=str(WEB)))
    print(f"Academic & Career Portal: http://localhost:{args.port}")
    for lang, ok in toolchain().items():
        print(f"  {lang:7s} {'ready' if ok else 'NOT INSTALLED'}")
    print("Press Ctrl+C to stop.", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
