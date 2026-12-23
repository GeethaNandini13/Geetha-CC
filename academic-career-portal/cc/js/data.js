/* All academic content. Source: Course Hand Out 22IT102003, Cloud Computing.
   Experiments, resources and tools below are only the STARTING data: once the site
   has opened, your edits are kept in the browser and these are not re-applied. */
const STUDENT = {
  name: "Pujala Geetha Nandini", rollNo: "24102A030099", department: "Data Science", section: "2",
  subject: "Cloud Computing", faculty: "Bosubabu", designation: "ASSISTANT PROFESSOR",
  university: "Mohan Babu University", degree: "B.Tech", year: "3rd Year",
  photo: "",   // optional: put a file in web/assets/images/ and write its path here
  social: { website: "", linkedin: "", github: "", instagram: "" }   // paste your full https:// links
};

const COURSE = {
  code: "22IT102003", title: "Cloud Computing", semester: "III B.Tech · VI Semester",
  year: "2025-26", instructor: "Mr. S. Bosubabu", email: "bosubabu.s@mbu.asia", hours: 45,
  intro: "Cloud computing delivers computing power, storage and software over the network, on demand. This portal follows the course from virtualization and cloud models through to platform and infrastructure services.",
  outcomes: [
    "Demonstrate knowledge on basic concepts and terminologies of Cloud Computing and Virtualization.",
    "Demonstrate knowledge on Cloud deployment models, Service models and Architectures.",
    "Analyze Cloud services, Applications and Capacity Planning.",
    "Use different PaaS application frameworks to construct Cloud applications.",
    "Develop web applications through Google, Microsoft and Amazon web services as per societal needs.",
    "Work independently or in teams to construct Cloud applications and present with effective communication."
  ]
};

const MODULES = [
  { id: "1", title: "Fundamental Cloud Computing and Virtualization", periods: 10, co: "CO1", icon: "cloud",
    groups: [
      ["Cloud Computing", ["Origin and influences", "Basic concepts and terminology", "Goals and benefits", "Risks and challenges", "Roles and boundaries", "Cloud characteristics"]],
      ["Introduction to Virtualization", ["Characteristics", "Taxonomy of virtualization technologies", "Pros and cons of virtualization"]],
      ["Virtualization Technologies", ["Xen", "VMware", "Hyper-V"]]
    ] },
  { id: "2", title: "Understanding Cloud Models and Architectures", periods: 8, co: "CO2", icon: "layers",
    groups: [
      ["Cloud Models", ["NIST model", "Cloud Cube model"]],
      ["Deployment models", ["Public", "Private", "Hybrid", "Community"]],
      ["Service models", ["IaaS", "PaaS", "SaaS"]],
      ["Exploring the Cloud Computing Stack", ["Composability", "Infrastructure", "Platforms", "Virtual Appliances", "Communication Protocols", "Applications"]],
      ["Connecting to the Cloud", ["The Jolicloud Netbook OS", "Chromium OS", "The Browser as an Operating System"]]
    ] },
  { id: "3", title: "Understanding Cloud Services, Applications and Capacity Planning", periods: 9, co: "CO3", icon: "gauge",
    groups: [
      ["Infrastructure as a Service (IaaS)", ["Understanding Cloud Services and Applications", "IaaS workloads", "Pods, aggregation, and silos"]],
      ["Platform and Software as a Service", ["Platform as a Service (PaaS)", "Software as a Service (SaaS)", "SaaS characteristics", "Open SaaS and SOA", "Salesforce.com and CRM SaaS"]],
      ["Identity as a Service (IDaaS)", ["Identity", "Networked identity service classes", "Identity system codes of conduct", "IDaaS interoperability"]],
      ["Compliance as a Service", ["Compliance as a Service (CaaS)"]],
      ["Capacity Planning: Defining Baseline and Metrics", ["Baseline measurements", "System metrics", "Load Testing", "Resource ceilings", "Server and instance types"]],
      ["Network Capacity and Scaling", ["Network Capacity and Scaling"]]
    ] },
  { id: "4", title: "Exploring Platform as a Service (PaaS)", periods: 10, co: "CO4", icon: "code",
    groups: [
      ["PaaS Application Frameworks", ["Drupal", "Eccentex AppBase 3.0", "LongJump", "Squarespace", "WaveMaker", "Wolf Frameworks"]],
      ["Platform as a Service using Google Web Services", ["Surveying the Google Application Portfolio", "Google Toolkit", "Working with the Google App Engine"]],
      ["Platform as a Service using Microsoft Cloud Services", ["Exploring Microsoft Cloud Services", "Defining the Windows Azure Platform"]],
      ["Windows Live", ["Windows Live Essentials", "Windows Live Home", "Windows Live for Mobile"]]
    ] },
  { id: "5", title: "Exploring Infrastructure as a Service (IaaS)", periods: 8, co: "CO5", icon: "server",
    groups: [
      ["Amazon Web Services", ["Understanding Amazon Web Services", "Amazon Web Service Components and Services"]],
      ["Working with the Elastic Compute Cloud (EC2)", ["Amazon Machine Images", "Pricing models", "System images and software", "Creating an account and instance on EC2"]],
      ["Working with Amazon Storage Systems", ["Amazon Simple Storage System (S3)", "Amazon Elastic Block Store (EBS)", "CloudFront"]],
      ["Understanding Amazon Database Services", ["Amazon SimpleDB", "Amazon Relational Database Service (RDS)", "Choosing a database for AWS"]]
    ] }
];

/* [name, description, instructions, [sub-experiments: name, description]] - wording follows the CHO exercises */
const SEED_EXPERIMENTS = [
  ["Virtual Machine on VirtualBox with Ubuntu", "Create a Virtual Machine on VirtualBox with Ubuntu 14 LTS files, 2 GB RAM and 200 GB hard disk configuration through Infrastructure as a Service (IaaS).",
    "Ubuntu 14.04 LTS is past its standard support period. Ask your faculty whether a newer LTS release is acceptable.", []],
  ["Windows Virtual Machine on Virtual PC", "Create a Virtual Machine on Virtual PC with Windows, 2 GB RAM and 200 GB hard disk configuration through Infrastructure as a Service (IaaS).",
    "Windows Virtual PC is discontinued and does not install on current Windows versions. Ask your faculty whether Hyper-V or VirtualBox may be used instead.", []],
  ["AWS Virtual Private Cloud", "Create a Virtual Private Cloud (VPC) with subnets, route table and Internet gateway using the AWS Management Console.", "", []],
  ["EC2 Instance and Online Bookstore Home Page", "Create a virtual machine instance with 2 GB RAM and 200 GB hard disk on AWS through Elastic Compute Cloud (EC2) and develop a home web page for online bookstore information.",
    "Check AWS pricing before you start, and terminate the instance and delete its volume when you finish.", []],
  ["S3 Bucket and Bookstore Catalogue", "Develop a catalogue web page for an online bookstore, create a Simple Storage Service (S3) bucket on AWS and upload the catalogue web page into it.", "", []],
  ["AWS Lambda with an S3 Event Trigger", "Compute tasks through an AWS Lambda function in an event-driven environment using Qwiklabs Cloud.", "", [
    ["Create an AWS Lambda function", ""], ["Configure an Amazon S3 bucket as a Lambda Event Source", ""],
    ["Trigger the function by uploading an object to Amazon S3", ""], ["Monitor Lambda S3 functions through Amazon CloudWatch Log", ""]]],
  ["Amazon DynamoDB Table Operations", "Compute tasks through Amazon DynamoDB using Qwiklabs Cloud.", "", [
    ["Create an Amazon DynamoDB table", ""], ["Enter data into the table", ""], ["Query the table", ""], ["Delete the table", ""]]],
  ["Google Cloud Pub/Sub and Assistant Application", "Perform Pub/Sub operations and build an Assistant application using Qwiklabs Cloud.",
    "Google shut down Conversational Actions in June 2023, so part (b) as written may not be possible. Ask your faculty about using Dialogflow on its own.", [
    ["Set up a Pub/Sub topic to hold data", ""], ["Subscribe to a topic to access the data", ""],
    ["Publish and consume messages with a pull subscriber", ""],
    ["Assistant application with Actions and Dialogflow", "Create a Google Assistant environment through Actions and Dialogflow for an application that generates quotes when prompted."]]],
  ["IBM Cloud: Python, Deployment and Chatbot", "Python programming, application deployment and chatbot development in the IBM Cloud environment.",
    "IBM has renamed some of these services since the handout was written (look for the watsonx names in the IBM Cloud catalogue).", [
    ["Python program using Watson Studio", ""], ["Deploy and run an application in IBM Cloud", ""], ["Chatbot using Watson Assistant", ""]]],
  ["Cloud Analyst Data Centre Simulation", "Simulate data centres with the Cloud Analyst tool and compare policies.", "", [
    ["Create two data centres in different regions", "10-20 physical hosts, 6-10 userbases, 100-250 executable instruction length per request."],
    ["Compare Service Broker and Load Balancing policies", "Evaluate, generate reports and sketch a comparison of the policies."]]],
  ["IoT Data on ThingSpeak Cloud", "Create an instance for connecting, monitoring and visualizing Internet of Things (IoT) device data through ThingSpeak cloud.", "", []],
  ["Mini Project", "Form a team of at most 3 members and work on the unique project assigned to the team.", "", []]
];

/* [type, title, details, url, module ("" = all)] */
const SEED_RESOURCES = [
  ["Textbook", "Cloud Computing Bible", "Barrie Sosinsky · Wiley India, 2011 (Reprint 2017)", "", ""],
  ["Textbook", "Cloud Computing: Concepts, Technology and Architecture", "Thomas Erl and Ricardo Puttini · Pearson, 2014 (Seventh Impression 2017)", "", ""],
  ["Reference book", "Mastering Cloud Computing", "Rajkumar Buyya, Christian Vecchiola and S. Thamarai Selvi · McGraw Hill Education, 2013 (Reprint 2017)", "", ""],
  ["Reference book", "Cloud Application Architectures", "George Reese · O'Reilly, 2009 (Reprint 2017)", "", ""],
  ["Video", "Coursera: Cloud Computing Basics", "Online course listed in the CHO", "https://www.coursera.org/learn/cloud-computing-basics", ""],
  ["Video", "YouTube lecture 1 (CHO list)", "Recommended cloud computing lecture", "https://www.youtube.com/watch?v=M988_fsOSWo", "1"],
  ["Video", "YouTube lecture 2 (CHO list)", "Recommended cloud computing lecture", "https://www.youtube.com/watch?v=_a6us8kaq0g", ""],
  ["Video", "Hybrid Cloud Explained (IBM)", "IBM video listed in the CHO", "https://www.ibm.com/blogs/nordic-msp/video-hybrid-cloud-explained/", "2"],
  ["Web", "Amazon Web Services", "Understanding Amazon Web Services", "https://aws.amazon.com/", "5"],
  ["Web", "Microsoft Cloud", "Exploring Microsoft Cloud Services", "https://www.microsoft.com/", "4"],
  ["Web", "Google Developers (Google Toolkit)", "Exploring the Google Toolkit", "https://code.google.com/", "4"],
  ["Web", "Qwiklabs", "Hands-on cloud environment", "https://www.qwiklabs.com/", ""],
  ["Web", "IBM Cloud", "IBM Cloud environment", "https://www.ibm.com/in-en/cloud", ""],
  ["Web", "CloudSim", "Cloud simulation toolkit", "http://www.cloudbus.org/cloudsim/", ""],
  ["Web", "ThingSpeak", "IoT analytics cloud", "https://thingspeak.com/", ""]
];

/* [name, icon, short description, website, module, learn-more text] */
const SEED_TOOLS = [
  ["AWS Management Console", "window", "Web console for managing AWS services.", "https://aws.amazon.com/console/", "5", "The single place to create and monitor AWS resources. Used for the VPC experiment."],
  ["Amazon EC2", "server", "Virtual servers in the AWS cloud.", "https://aws.amazon.com/ec2/", "5", "Launch an instance from an Amazon Machine Image, choose an instance type, and stop or terminate it when done."],
  ["Amazon S3", "bucket", "Object storage organised in buckets.", "https://aws.amazon.com/s3/", "5", "Store files as objects in buckets. Used to publish the bookstore catalogue and to trigger Lambda."],
  ["AWS Lambda", "bolt", "Run code in response to events.", "https://aws.amazon.com/lambda/", "5", "Functions run when an event arrives, such as an upload to S3. Logs go to Amazon CloudWatch."],
  ["Amazon DynamoDB", "database", "Managed NoSQL key-value database.", "https://aws.amazon.com/dynamodb/", "5", "Create tables, add items and query them by key."],
  ["Google Cloud Console", "window", "Web console for Google Cloud.", "https://console.cloud.google.com/", "4", "Manage Google Cloud projects, services and billing."],
  ["Google App Engine", "code", "Google's platform for hosting applications.", "https://cloud.google.com/appengine", "4", "Deploy application code without managing servers."],
  ["Microsoft Azure Portal", "layers", "Web console for Microsoft Azure.", "https://portal.azure.com/", "4", "Azure is the current name of the Windows Azure Platform in the syllabus."],
  ["IBM Cloud", "cloud", "IBM's cloud platform.", "https://cloud.ibm.com/", "", "Used for the Watson Studio, deployment and chatbot exercises."],
  ["VirtualBox", "window", "Free desktop virtualization software.", "https://www.virtualbox.org/", "1", "Create and run virtual machines on your own computer."],
  ["CloudSim", "gauge", "Toolkit for simulating cloud data centres.", "http://www.cloudbus.org/cloudsim/", "3", "Cloud Analyst, used in the simulation experiment, is built on CloudSim."],
  ["ThingSpeak", "signal", "Collect and chart IoT device data.", "https://thingspeak.com/", "", "Send readings to a channel and visualise them as charts."],
  ["Google Cloud Pub/Sub", "signal", "Messaging between applications.", "https://cloud.google.com/pubsub", "", "Publishers send messages to a topic; subscribers pull or receive them."]
];

const LANGS = [["java", "Java"], ["python", "Python"], ["c", "C"], ["cpp", "C++"]];
const STARTER = {
  java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        String name = in.hasNextLine() ? in.nextLine() : "Cloud";\n        System.out.println("Hello, " + name + "!");\n    }\n}\n',
  python: 'import sys\n\nname = sys.stdin.readline().strip() or "Cloud"\nprint(f"Hello, {name}!")\n',
  c: '#include <stdio.h>\n\nint main(void) {\n    char name[100] = "Cloud";\n    scanf("%99s", name);\n    printf("Hello, %s!\\n", name);\n    return 0;\n}\n',
  cpp: '#include <iostream>\n#include <string>\n\nint main() {\n    std::string name = "Cloud";\n    std::getline(std::cin, name);\n    if (name.empty()) name = "Cloud";\n    std::cout << "Hello, " << name << "!" << std::endl;\n}\n'
};
