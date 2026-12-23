# Academic & Career Portal

One central portal that combines your **Data Science** and **Cloud Computing** projects with
Hackathons, Projects, SkillLearn (Hands-On, Certificates) and Career management.

    HOME | SUBJECTS | HACKATHONS | PROJECTS | SKILLLEARN | CAREER

## Start
1. Extract the ZIP.
2. Windows: double-click `start.bat`. macOS / Linux: `sh start.sh`.
3. Open http://localhost:8000

Needs Python 3.10+. For the Cloud Computing code editor also install a JDK (Java) and GCC (C / C++);
the server window shows which languages are ready. The portal, the DS project and everything except
Java/C/C++ execution also work on a static host (e.g. GitHub Pages); there, Cloud Computing's Run Code
reports that the runner is offline. The runner executes code on your own computer and is **not** a
sandbox: only run code you understand, and do not expose the server to a network.

## How it is organised
    index.html, css/portal.css, js/*   the portal (vanilla JS, no build step)
    ds/                                your Data Science project (only the bridge script added)
    cc/                                your Cloud Computing project (only the bridge script added)
    shared/bridge.js                   separate storage per project + "Back to Portal" button
    server.py                          static server + Cloud Computing code runner (/cc/api/run)
    docs/                              original DS notes

* **Subjects** and **SkillLearn** menus stay hidden until clicked.
* DS and CC open at `ds/index.html` and `cc/index.html`; direct links work and they run independently.
* DS and CC both used the same `mbu_*` localStorage keys, so `bridge.js` prefixes them (`ds:` / `cc:`).

## Your data
Hackathons, projects, activities, certificates, career entries and uploaded files live in this browser's
IndexedDB (`academic-portal`). They survive refresh and restart, but do **not** move to another browser or
computer, and "Clear site data" erases them, so keep your original files. Uploads are limited to 80 MB each.
DS and CC keep their own data separately.

## Customising
* Fields, categories and card layout: `js/sections.js`.
* Aqua palette: variables at the top of `css/portal.css`. Light/dark toggle is in the top bar.
