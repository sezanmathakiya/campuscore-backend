import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const db = new URL(process.env.DATABASE_URL);

assert.equal(process.env.NODE_ENV, "test");
assert.equal(db.hostname, "127.0.0.1");
assert.match(db.pathname, /^\/campuscore_regression_\d+$/);

const { prisma, connectDatabase, disconnectDatabase } =
    await import("../dist/config/database.js");

const appModule = await import("../dist/app.js");

const app = [appModule.app, appModule.default]
    .find(value => typeof value?.listen === "function");

assert.ok(app, "Express app export not found");

const { findDueReminders, deliverReminder, runReminders } =
    await import("../dist/services/reminder.service.js");

const { escapeHtml, formatDueDate } =
    await import("../dist/services/email.service.js");

const { createClient } =
    await import("@supabase/supabase-js");

const storage = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } }
).storage.from("campuscore-files");

let server;
let base;
let passed = 0;
let adminToken;

const owners = [];
const password = randomUUID() + "Aa1!";
const suffix = randomUUID();

function pass(name) {
    passed++;
    console.log(`PASS ${passed}: ${name}`);
}

async function api(method, path, status, token, body) {

    const headers = {};

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const options = {
        method,
        headers,
        signal: AbortSignal.timeout(30000)
    };

    if (body instanceof FormData) {
        options.body = body;
    } else if (body !== undefined) {
        headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    const response = await fetch(base + path, options);
    const text = await response.text();

    assert.equal(
        response.status,
        status,
        `${method} ${path}: ${text.slice(0, 300)}`
    );

    pass(`${method} ${path} -> ${status}`);

    return text ? JSON.parse(text) : null;
}

async function register(name) {

    const email = `${name.toLowerCase()}.${suffix}@example.invalid`;

    const result = await api(
        "POST", "/api/auth/register", 201, adminToken,
        { username: name, email, password, role: "student" }
    );

    owners.push(result.user.id);

    assert.equal(result.user.email, email);
    assert.equal("password_hash" in result.user, false);

    return { email, id: result.user.id };
}

async function login(user) {

    const result = await api(
        "POST", "/api/auth/login", 200, null,
        { email: user.email, password }
    );

    assert.equal(result.user.id, user.id);
    assert.equal(result.expiresIn, 3600);
    assert.ok(result.token);

    return result.token;
}

try {

    await connectDatabase();

    server = await new Promise((resolve, reject) => {
        const instance = app.listen(0, "127.0.0.1", () => {
            resolve(instance);
        });
        instance.on("error", reject);
    });

    base = `http://127.0.0.1:${server.address().port}`;

    await api("GET", "/api/health", 200);
    await api("GET", "/api/auth/me", 401);
    await api("GET", "/api/subjects", 401);
    await api("GET", "/api/tasks", 401);
    await api("GET", "/api/dashboard", 401);
    await api("GET", "/api/files", 401);
    await api("GET", "/missing-test-route", 404);

    await api("POST", "/api/auth/register", 401, null, {});
    const bcrypt = (await import("bcryptjs")).default;
    const college = await prisma.colleges.create({data:{name:"Regression college"}});
    const admin = await prisma.users.create({data:{username:"Regression admin",email:`admin.${suffix}@example.invalid`,password_hash:await bcrypt.hash(password,12),active:true}});
    await prisma.memberships.create({data:{college_id:college.id,user_id:admin.id,role:"admin"}});
    adminToken = await login(admin);
    await api("POST", "/api/auth/register", 400, adminToken, {
        username: "x",
        email: "invalid",
        password: "123"
    });

    const a = await register("RegressionA");
    const b = await register("RegressionB");

    await api("POST", "/api/auth/register", 409, adminToken, {
        role: "student",
        username: "Duplicate",
        email: a.email,
        password
    });

    await api("POST", "/api/auth/login", 401, null, {
        email: a.email,
        password: "incorrect-password"
    });

    const ta = await login(a);
    const tb = await login(b);
    await api("POST", "/api/auth/register", 403, ta, {});
    await api("PATCH", `/api/accounts/${b.id}/status`, 403, ta, {active:false});

    await api("GET", "/api/auth/me", 401, "invalid-token");

    // Academic integration: real HTTP requests and local PostgreSQL constraints.
    const ac = (method, path, status, body, token = adminToken) =>
        api(method, `/api/academic${path}`, status, token, body);
    const create = async (path, body) => (await ac("POST", path, 201, body)).item;
    await ac("GET", "/departments", 401, undefined, null);
    await ac("GET", "/departments", 403, undefined, ta);
    await ac("POST", "/departments", 400, {name:"",code:"IT"});
    const dep = await create("/departments", {name:"Computing",code:"IT"});
    await ac("POST", "/departments", 409, {name:"Duplicate",code:"IT"});
    await ac("POST", "/courses", 409, {name:"Invalid",code:"BAD",department_id:randomUUID()});
    const course = await create("/courses", {name:"MCA",code:"MCA",department_id:dep.id});
    const year = await create("/academic-years", {name:"2026-27",code:"2026"});
    const sem = await create("/semesters", {name:"Semester 1",code:"S1",course_id:course.id,year_id:year.id});
    const div = await create("/divisions", {name:"Division A",code:"A",semester_id:sem.id});
    const divB = await create("/divisions", {name:"Division B",code:"B",semester_id:sem.id});
    const sub = await create("/academic-subjects", {name:"Database",code:"DB",semester_id:sem.id});
    await ac("PATCH", `/departments/${dep.id}`, 204, {name:"Computer Science"});
    const found = await ac("GET", "/departments?search=Computer", 200);
    assert.equal(found.items[0].id, dep.id);
    await ac("GET", "/departments?limit=101", 400);
    await create("/students", {user_id:a.id,division_id:div.id,enrollment_number:"ST001"});
    await ac("POST", "/students", 409, {user_id:b.id,division_id:divB.id,enrollment_number:"ST001"});
    await create("/students", {user_id:b.id,division_id:divB.id,enrollment_number:"ST002"});
    await ac("PATCH", `/students/${a.id}`, 204, {enrollment_number:"ST003"});
    const faculty = (await api("POST", "/api/auth/register", 201, adminToken, {username:"Faculty Test",email:`faculty.${suffix}@example.invalid`,password,role:"faculty"})).user;
    owners.push(faculty.id);
    await create("/faculties", {user_id:faculty.id,department_id:dep.id,employee_number:"FAC001"});
    await ac("PATCH", `/faculties/${faculty.id}`, 204, {employee_number:"FAC002"});
    const cls = await create("/classes", {division_id:div.id,academic_subject_id:sub.id,faculty_id:faculty.id});
    await ac("POST", "/classes", 409, {division_id:div.id,academic_subject_id:sub.id,faculty_id:faculty.id});
    await ac("POST", `/classes/${cls.id}/enrollments`, 400, {student_id:b.id});
    await create(`/classes/${cls.id}/enrollments`, {student_id:a.id});
    await ac("POST", `/classes/${cls.id}/enrollments`, 409, {student_id:a.id});
    const enrolled = await ac("GET", `/classes/${cls.id}/enrollments`, 200);
    assert.equal(enrolled.items.length, 1);
    assert.equal(enrolled.items[0].student_id, a.id);
    pass("Academic allocation and enrollment integrity");
    const lecture = await prisma.lectures.create({data:{class_id:cls.id,starts_at:new Date(Date.now()-7200000),ends_at:new Date(Date.now()-3600000)}});
    const attendancePath = `/api/attendance/lectures/${lecture.id}`;
    const records = {records:[{student_id:a.id,present:true}]};
    await api("POST", attendancePath, 403, ta, records);
    await api("POST", attendancePath, 400, adminToken, {records:[{student_id:b.id,present:true}]});
    await api("POST", attendancePath, 400, adminToken, {records:[...records.records,...records.records]});
    await api("POST", attendancePath, 201, adminToken, records);
    await api("POST", attendancePath, 409, adminToken, records);
    const attendanceReport = await api("GET", "/api/attendance/report", 200, ta);
    assert.equal(attendanceReport.overall[0].percentage,100);
    const privateReport = await api("GET", "/api/attendance/report", 200, tb);
    assert.equal(privateReport.overall.length,0);
    pass("Attendance percentage and student privacy");

    const room = (await api("POST", "/api/timetable/classrooms", 201, adminToken, {code:"R101",capacity:60})).item;
    await api("POST", "/api/timetable/classrooms", 403, ta, {code:"R102",capacity:60});
    await api("POST", "/api/timetable/classrooms", 409, adminToken, {code:"R101",capacity:60});
    const from = new Date(Date.now()+86400000).toISOString();
    const to = new Date(Date.now()+90000000).toISOString();
    const slot = {class_id:cls.id,classroom_id:room.id,starts_at:from,ends_at:to};
    const scheduled = (await api("POST", "/api/timetable/lectures", 201, adminToken, slot)).item;
    await api("POST", "/api/timetable/lectures", 409, adminToken, slot);
    const timetableQuery = `/api/timetable/lectures?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
    assert.equal((await api("GET", timetableQuery, 200, ta)).items.length,1);
    assert.equal((await api("GET", timetableQuery, 200, tb)).items.length,0);
    const reschedulePath = `/api/timetable/lectures/${scheduled.id}`;
    const movedSlot = {classroom_id:room.id,starts_at:new Date(Date.parse(from)+86400000).toISOString(),ends_at:new Date(Date.parse(to)+86400000).toISOString()};
    await api("PATCH", reschedulePath, 403, ta, movedSlot);
    await api("PATCH", reschedulePath, 400, adminToken, {...movedSlot,ends_at:movedSlot.starts_at});
    const blocker = (await api("POST", "/api/timetable/lectures", 201, adminToken, {...movedSlot,class_id:cls.id})).item;
    await api("PATCH", reschedulePath, 409, adminToken, movedSlot);
    await api("DELETE", `/api/timetable/lectures/${blocker.id}`, 204, adminToken);
    assert.equal((await api("PATCH", reschedulePath, 200, adminToken, movedSlot)).item.starts_at,movedSlot.starts_at);
    assert.equal((await api("GET", timetableQuery, 200, ta)).items.length,0);
    await api("DELETE", `/api/timetable/lectures/${scheduled.id}`, 204, adminToken);



    const recurringPath = "/api/timetable/lectures/recurring";
    const recurringStart = new Date(Date.now()+14*86400000);
    const recurringEnd = new Date(recurringStart.getTime()+7*86400000);
    const recurring = {class_id:cls.id,classroom_id:room.id,start_date:recurringStart.toISOString().slice(0,10),end_date:recurringEnd.toISOString().slice(0,10),weekdays:[recurringStart.getUTCDay()||7],start_time:"09:00",end_time:"10:00"};
    await api("POST", recurringPath, 403, ta, recurring);
    await api("POST", recurringPath, 400, adminToken, {...recurring,end_time:"08:00"});
    await api("POST", recurringPath, 400, adminToken, {...recurring,weekdays:[1,1]});
    const series = await api("POST", recurringPath, 201, adminToken, recurring);
    assert.equal(series.count,2);
    assert.equal(series.items.length,2);
    assert.ok(series.items.every(item=>item.starts_at.endsWith("T03:30:00.000Z")));
    await api("POST", recurringPath, 409, adminToken, recurring);
    const extended = {...recurring,end_date:new Date(recurringEnd.getTime()+7*86400000).toISOString().slice(0,10)};
    await api("POST", recurringPath, 409, adminToken, extended);
    const thirdDate=extended.end_date;
    const thirdQuery=`/api/timetable/lectures?from=${encodeURIComponent(thirdDate+"T00:00:00Z")}&to=${encodeURIComponent(thirdDate+"T23:59:59Z")}`;
    assert.equal((await api("GET",thirdQuery,200,ta)).items.length,0);
    for(const item of series.items)await api("DELETE",`/api/timetable/lectures/${item.id}`,204,adminToken);

    const assignmentBody = {class_id:cls.id,title:"SQL practice",description:"Write queries",due_at:from,max_marks:20};
    await api("POST", "/api/assignments", 403, ta, assignmentBody);
    const assignment = (await api("POST", "/api/assignments", 201, adminToken, assignmentBody)).item;
    await api("GET", `/api/assignments/class/${cls.id}`, 404, tb);
    await api("GET", `/api/assignments/class/${cls.id}`, 200, ta);
    const submissionPath = `/api/assignments/${assignment.id}/submissions`;
    await api("POST", submissionPath, 404, tb, {answer:"SQL"});
    const submission = (await api("POST", submissionPath, 201, ta, {answer:"SELECT 1"})).item;
    await api("POST", submissionPath, 409, ta, {answer:"SELECT 2"});
    const gradePath = `/api/assignments/submissions/${submission.id}/grade`;
    await api("PATCH", gradePath, 403, ta, {marks:20,feedback:"OK"});
    await api("PATCH", gradePath, 400, adminToken, {marks:21,feedback:"OK"});
    await api("PATCH", gradePath, 200, adminToken, {marks:19,feedback:"OK"});
    assert.equal((await api("GET", submissionPath, 200, ta)).items[0].marks,19);

    const examBody = {class_id:cls.id,title:"Internal SQL",kind:"internal",starts_at:new Date(Date.now()-7200000).toISOString(),ends_at:new Date(Date.now()-3600000).toISOString(),max_marks:50,pass_marks:25};
    await api("POST", "/api/exams", 403, ta, examBody);
    await api("POST", "/api/exams", 400, adminToken, {...examBody,pass_marks:51});
    const exam = (await api("POST", "/api/exams", 201, adminToken, examBody)).item;
    await api("POST", "/api/exams", 409, adminToken, {...examBody,title:"Conflict"});
    const ep = `/api/exams/${exam.id}`;
    await api("GET", `${ep}/results`, 404, ta);
    await api("POST", `${ep}/publish`, 409, adminToken);
    await api("PUT", `${ep}/marks`, 403, ta, {student_id:a.id,marks:30});
    await api("PUT", `${ep}/marks`, 400, adminToken, {student_id:a.id,marks:51});
    await api("PUT", `${ep}/marks`, 200, adminToken, {student_id:a.id,marks:30});
    await api("POST", `${ep}/publish`, 200, adminToken);
    assert.equal((await api("GET", `${ep}/results`, 200, ta)).items[0].result,"pass");
    await api("GET", `${ep}/results`, 404, tb);
    await api("PUT", `${ep}/marks`, 409, adminToken, {student_id:a.id,marks:20});

    const correction={student_id:a.id,marks:0,absent:true,reason:"Verified absence"};
    await api("PATCH", `${ep}/correction`,403,ta,correction);
    await api("PATCH", `${ep}/correction`,400,adminToken,{...correction,marks:1});
    await api("PATCH", `${ep}/correction`,200,adminToken,correction);
    assert.equal((await api("GET", `${ep}/results`,200,ta)).items[0].result,"absent");
    await api("GET", `${ep}/corrections`,403,ta);
    const history=await api("GET", `${ep}/corrections`,200,adminToken);
    assert.equal(history.items[0].old_marks,30);
    await api("PATCH", `${ep}/correction`,409,adminToken,correction);
    await api("PATCH", `${ep}/correction`,200,adminToken,{...correction,marks:30,absent:false});
    const requestBody = {kind:"leave",reason:"Personal leave",from_date:"2027-01-01",to_date:"2027-01-02"};
    await api("POST", "/api/requests", 403, adminToken, requestBody);
    await api("POST", "/api/requests", 400, ta, {...requestBody,to_date:"2026-01-01"});
    const leave = (await api("POST", "/api/requests", 201, ta, requestBody)).item;
    const rp = `/api/requests/${leave.id}`;
    assert.equal((await api("GET", "/api/requests", 200, tb)).items.length,0);
    await api("PATCH", `${rp}/cancel`, 404, tb);
    await api("PATCH", `${rp}/decision`, 403, ta, {status:"approved",remarks:"OK"});
    await api("PATCH", `${rp}/decision`, 200, adminToken, {status:"approved",remarks:"OK"});
    await api("PATCH", `${rp}/decision`, 409, adminToken, {status:"rejected",remarks:"No"});
    await api("PATCH", `${rp}/cancel`, 409, ta);
    assert.equal((await api("GET", "/api/requests?status=approved", 200, ta)).items[0].status,"approved");
    const cert = (await api("POST", "/api/requests", 201, ta, {kind:"bonafide",reason:"Scholarship"})).item;
    await api("PATCH", `/api/requests/${cert.id}/cancel`, 204, ta);

    const noticeBody={title:"Class notice",body:"Bring notes",division_id:div.id};
    await api("POST", "/api/notifications/notices", 403, ta, noticeBody);
    await api("POST", "/api/notifications/notices", 404, adminToken, {...noticeBody,division_id:randomUUID()});
    assert.equal((await api("POST", "/api/notifications/notices", 201, adminToken, noticeBody)).count,1);
    const inbox=await api("GET", "/api/notifications?unread=true", 200, ta);
    assert.equal(inbox.items.length,2);
    assert.ok(inbox.items.some(x=>x.kind==="request"));
    const notice=inbox.items.find(x=>x.kind==="notice");
    assert.equal((await api("GET", "/api/notifications", 200, tb)).items.length,0);
    await api("PATCH", `/api/notifications/${notice.id}/read`, 404, tb);
    await api("PATCH", `/api/notifications/${notice.id}/read`, 204, ta);
    await api("PATCH", `/api/notifications/${notice.id}/read`, 204, ta);
    assert.equal((await api("GET", "/api/notifications?unread=true", 200, ta)).unread,1);
    await api("GET", "/api/notifications?limit=101", 400, ta);

    const dash = "/api/erp-dashboard";
    await api("GET", `${dash}/admin`, 401);
    await api("GET", `${dash}/admin`, 403, ta);
    await api("GET", `${dash}/faculty`, 403, ta);
    await api("GET", `${dash}/student`, 403, adminToken);
    const adminDash = await api("GET", `${dash}/admin`, 200, adminToken);
    assert.equal(adminDash.classCount, 1);
    const facultyToken = await login(faculty);
    const facultyDash = await api("GET", `${dash}/faculty`, 200, facultyToken);
    assert.equal(facultyDash.classCount, 1);
    assert.equal(facultyDash.pendingGrading, 0);
    const studentDash = await api("GET", `${dash}/student`, 200, ta);
    assert.equal(studentDash.attendance.percentage, 100);
    assert.equal(studentDash.pendingAssignments, 0);
    assert.equal(studentDash.results[0].marks, 30);
    assert.equal(studentDash.unread, 1);
    const emptyDash = await api("GET", `${dash}/student`, 200, tb);
    assert.equal(emptyDash.classCount, 0);
    assert.equal(emptyDash.attendance.percentage, null);
    assert.equal(emptyDash.results.length, 0);
    pass("ERP dashboard metrics and student privacy");

    const profile = await api("GET", "/api/auth/me", 200, ta);
    assert.equal(profile.user.id, a.id);

    const stored = await prisma.users.findUnique({
        where: { id: a.id }
    });

    assert.notEqual(stored.password_hash, password);
    assert.match(stored.password_hash, /^\$2[aby]\$/);
    pass("Password stored as bcrypt hash");

    await api("POST", "/api/subjects", 400, ta, {
        name: ""
    });

    const { subject: s } = await api(
        "POST", "/api/subjects", 201, ta,
        { name: "Database Systems", description: "Test" }
    );

    const { subject: sb } = await api(
        "POST", "/api/subjects", 201, tb,
        { name: "Private Subject" }
    );

    const list = await api("GET", "/api/subjects", 200, ta);

    assert.equal(list.subjects.length, 1);
    assert.equal(list.subjects[0].id, s.id);

    await api("GET", `/api/subjects/${s.id}`, 200, ta);
    await api("GET", `/api/subjects/${s.id}`, 404, tb);

    await api("PATCH", `/api/subjects/${s.id}`, 404, tb, {
        name: "Unauthorized"
    });

    await api("DELETE", `/api/subjects/${s.id}`, 404, tb);

    const updated = await api(
        "PATCH", `/api/subjects/${s.id}`, 200, ta,
        { name: "Advanced DBMS" }
    );

    assert.equal(updated.subject.name, "Advanced DBMS");

    await api("PATCH", `/api/subjects/${s.id}`, 400, ta, {});
    await api("GET", "/api/subjects/invalid-id", 400, ta);

    const due = new Date(Date.now() + 3600000).toISOString();

    await api("POST", "/api/tasks", 400, ta, {
        subject_id: s.id,
        title: ""
    });

    await api("POST", "/api/tasks", 404, ta, {
        subject_id: sb.id,
        title: "Cross-owner task"
    });

    const { task: t } = await api(
        "POST", "/api/tasks", 201, ta,
        {
            subject_id: s.id,
            title: "Regression SQL",
            priority: "high",
            due_date: due
        }
    );

    assert.equal(t.status, "pending");
    assert.equal(t.priority, "high");

    await api("GET", `/api/tasks/${t.id}`, 200, ta);
    await api("GET", `/api/tasks/${t.id}`, 404, tb);

    await api("PATCH", `/api/tasks/${t.id}`, 404, tb, {
        title: "Unauthorized"
    });

    await api("DELETE", `/api/tasks/${t.id}`, 404, tb);

    await api("PATCH", `/api/tasks/${t.id}`, 404, ta, {
        subject_id: sb.id
    });

    const filtered = await api(
        "GET",
        "/api/tasks?status=pending&priority=high&search=sql&page=1&limit=1&sortBy=title&sortOrder=asc",
        200, ta
    );

    assert.equal(filtered.tasks[0].id, t.id);
    assert.equal(filtered.pagination.total, 1);

    const privateTasks = await api("GET", "/api/tasks", 200, tb);
    assert.equal(privateTasks.tasks.length, 0);

    await api("GET", "/api/tasks?limit=101", 400, ta);

    await api("DELETE", `/api/subjects/${s.id}`, 409, ta);

    const dashboard = await api("GET", "/api/dashboard", 200, ta);

    assert.equal(dashboard.stats.totalTasks, 1);
    assert.equal(dashboard.stats.pending, 1);

    const otherDashboard = await api("GET", "/api/dashboard", 200, tb);
    assert.equal(otherDashboard.stats.totalTasks, 0);

    const progress = await api("GET", "/api/dashboard/subjects", 200, ta);
    assert.equal(progress.subjects[0].total, 1);

    const activity = await api("GET", "/api/dashboard/activity", 200, ta);
    assert.equal(activity.activity.length, 7);

    const upcoming = await api("GET", "/api/dashboard/upcoming", 200, ta);
    assert.ok(upcoming.tasks.some(row => row.id === t.id));

    const reminders = await findDueReminders(new Date(), a.id);
    const reminder = reminders.find(row => row.id === t.id);

    assert.ok(reminder);
    pass("Due reminder selection");

    await assert.rejects(
        deliverReminder(reminder, async () => {
            throw new Error("Simulated SMTP failure");
        })
    );

    const released = await prisma.tasks.findUnique({
        where: { id: t.id }
    });

    assert.equal(released.reminder_sent, false);
    pass("Failed email releases reminder claim");

    let deliveries = 0;

    const sender = async () => {
        deliveries++;
        return { accepted: [a.email] };
    };

    const claims = await Promise.all([
        deliverReminder(reminder, sender),
        deliverReminder(reminder, sender)
    ]);

    assert.equal(deliveries, 1);
    assert.equal(claims.filter(Boolean).length, 1);
    pass("Concurrent reminder duplicate prevention");

    const completed = await api(
        "PATCH", `/api/tasks/${t.id}`, 200, ta,
        { status: "completed" }
    );

    assert.ok(completed.task.completed_at);

    const completedStats = await api(
        "GET", "/api/dashboard", 200, ta
    );

    assert.equal(completedStats.stats.completionRate, 100);

    const reopened = await api(
        "PATCH", `/api/tasks/${t.id}`, 200, ta,
        { status: "pending" }
    );

    assert.equal(reopened.task.completed_at, null);
    assert.equal(reopened.task.reminder_sent, false);

    const skipped = await runReminders();
    assert.equal(skipped.skipped, true);

    assert.equal(escapeHtml("<script>"), "&lt;script&gt;");
    assert.match(formatDueDate(new Date()), /IST$/);
    pass("Email formatting and disabled worker");

    const invalidFile = new FormData();

    invalidFile.append(
        "file",
        new Blob(["invalid"], { type: "application/x-msdownload" }),
        "invalid.exe"
    );

    await api("POST", "/api/files", 415, ta, invalidFile);

    const content = `CampusCore regression ${suffix}`;
    const form = new FormData();

    form.append(
        "file",
        new Blob([content], { type: "text/plain" }),
        "regression.txt"
    );

    const { file: f } = await api(
        "POST", "/api/files", 201, ta, form
    );

    const files = await api("GET", "/api/files", 200, ta);
    assert.equal(files.files[0].id, f.id);

    await api("GET", `/api/files/${f.id}`, 200, ta);
    await api("GET", `/api/files/${f.id}`, 404, tb);
    await api("DELETE", `/api/files/${f.id}`, 404, tb);

    await api("GET", `/api/files/${f.id}/download`, 404, tb);

    const download = await api(
        "GET", `/api/files/${f.id}/download`, 200, ta
    );

    assert.equal(download.expiresIn, 300);

    const downloaded = await fetch(download.url, {
        signal: AbortSignal.timeout(30000)
    });

    assert.equal(downloaded.status, 200);
    assert.equal(await downloaded.text(), content);
    pass("Signed download content integrity");

    await api("POST", `/api/tasks/${t.id}/files`, 404, tb, {
        file_id: f.id
    });

    await api("POST", `/api/tasks/${t.id}/files`, 201, ta, {
        file_id: f.id
    });

    await api("POST", `/api/tasks/${t.id}/files`, 409, ta, {
        file_id: f.id
    });

    const attachments = await api(
        "GET", `/api/tasks/${t.id}/files`, 200, ta
    );

    assert.equal(attachments.files[0].id, f.id);

    await api("GET", `/api/tasks/${t.id}/files`, 404, tb);

    await api(
        "DELETE", `/api/tasks/${t.id}/files/${f.id}`, 404, tb
    );

    await api(
        "DELETE", `/api/tasks/${t.id}/files/${f.id}`, 204, ta
    );

    await api("DELETE", `/api/files/${f.id}`, 204, ta);
    await api("GET", `/api/files/${f.id}`, 404, ta);

    const submissionForm = new FormData();
    submissionForm.append("file",new Blob([content],{type:"text/plain"}),"assignment.txt");
    const submittedFile=(await api("POST","/api/files",201,ta,submissionForm)).file;
    const fileAssignment=(await api("POST","/api/assignments",201,adminToken,{...assignmentBody,title:"File assignment"})).item;
    const fileSubmissionPath=`/api/assignments/${fileAssignment.id}/submissions`;
    await api("POST",fileSubmissionPath,400,ta,{});
    await api("POST",fileSubmissionPath,404,ta,{file_id:(await import("node:crypto")).randomUUID()});
    await api("POST",fileSubmissionPath,404,tb,{file_id:submittedFile.id});
    const fileSubmission=(await api("POST",fileSubmissionPath,201,ta,{file_id:submittedFile.id})).item;
    assert.equal(fileSubmission.file_id,submittedFile.id);
    assert.equal(fileSubmission.answer,"");
    const submissionDownload=`/api/assignments/submissions/${fileSubmission.id}/download`;
    await api("GET",submissionDownload,404,tb);
    await api("GET",submissionDownload,200,ta);
    await api("GET",submissionDownload,200,adminToken);
    const facultyDownload=await api("GET",submissionDownload,200,facultyToken);
    assert.equal(facultyDownload.expiresIn,300);
    const submittedContent=await fetch(facultyDownload.url,{signal:AbortSignal.timeout(30000)});
    assert.equal(submittedContent.status,200);
    assert.equal(await submittedContent.text(),content);
    pass("Assignment signed download integrity");
    await api("DELETE",`/api/files/${submittedFile.id}`,409,ta);
    await api("GET",`/api/files/${submittedFile.id}`,200,ta);
    await api("GET",`/api/assignments/submissions/${submission.id}/download`,404,ta);

    const requestForm=new FormData();
    requestForm.append("file",new Blob([content],{type:"text/plain"}),"support.txt");
    const requestFile=(await api("POST","/api/files",201,ta,requestForm)).file;
    await api("POST","/api/requests",404,tb,{...requestBody,file_id:requestFile.id});
    await api("POST","/api/requests",404,ta,{...requestBody,file_id:(await import("node:crypto")).randomUUID()});
    const attachedRequest=(await api("POST","/api/requests",201,ta,{...requestBody,kind:"medical_leave",file_id:requestFile.id})).item;
    assert.equal(attachedRequest.file_id,requestFile.id);
    const requestDownload=`/api/requests/${attachedRequest.id}/download`;
    await api("GET",requestDownload,404,tb);
    await api("GET",requestDownload,404,facultyToken);
    await api("GET",requestDownload,200,ta);
    const adminRequestDownload=await api("GET",requestDownload,200,adminToken);
    const requestContent=await fetch(adminRequestDownload.url,{signal:AbortSignal.timeout(30000)});
    assert.equal(requestContent.status,200);
    assert.equal(await requestContent.text(),content);
    pass("Request signed download integrity");
    await api("DELETE",`/api/files/${requestFile.id}`,409,ta);
    await api("GET",`/api/requests/${leave.id}/download`,404,adminToken);
    await api("PATCH",`/api/requests/${attachedRequest.id}/decision`,200,adminToken,{status:"approved",remarks:"Verified"});

    await api("DELETE", `/api/tasks/${t.id}`, 204, ta);
    await api("GET", `/api/tasks/${t.id}`, 404, ta);

    await api("DELETE", `/api/subjects/${s.id}`, 204, ta);
    await api("DELETE", `/api/subjects/${sb.id}`, 204, tb);

    await api("PATCH", `/api/accounts/${b.id}/status`, 204, adminToken, {active:false});
    await api("GET", "/api/auth/me", 401, tb);
    await api("POST", "/api/auth/login", 401, null, {email:b.email,password});
    await api("PATCH", `/api/accounts/${b.id}/status`, 204, adminToken, {active:true});
    const newToken = await login(b);
    await api("PATCH", "/api/accounts/password", 204, newToken, {current:password,password:password+"x"});
    await api("GET", "/api/auth/me", 401, newToken);
    await api("POST", "/api/auth/login", 401, null, {email:b.email,password});
    await api("POST", "/api/auth/login", 200, null, {email:b.email,password:password+"x"});
    const {queueAcademicAlerts,deliverAcademicNotifications}=await import("../dist/services/academic-notification.service.js");
    const alertNow=new Date();
    await queueAcademicAlerts(alertNow);
    assert.equal(await queueAcademicAlerts(alertNow),0);
    passed++; console.log(`PASS ${passed}: Academic alert deduplication`);
    const mockSent=[];
    const delivery=await deliverAcademicNotifications(async input=>{mockSent.push(input.email);return {accepted:[input.email]};},alertNow);
    assert.ok(delivery.sent>0);
    assert.equal(delivery.failed,0);
    assert.ok(mockSent.every(email=>email.endsWith("@example.invalid")));
    passed++; console.log(`PASS ${passed}: Mock academic email delivery`);
    assert.equal((await deliverAcademicNotifications(async()=>{throw new Error("Duplicate send");},alertNow)).sent,0);
    passed++; console.log(`PASS ${passed}: Academic email repeat prevention`);
    const protectedResponse = await fetch(base + "/api/auth/me", {headers:{Authorization:`Bearer ${ta}`}});
    assert.equal(protectedResponse.status,200);
    assert.equal(protectedResponse.headers.get("cache-control"),"no-store");
    pass("Authenticated responses prohibit caching");
    const deniedResponse = await fetch(base + "/api/auth/me");
    assert.equal(deniedResponse.status,401);
    assert.equal(deniedResponse.headers.get("cache-control"),"no-store");
    assert.equal(deniedResponse.headers.get("x-content-type-options"),"nosniff");
    assert.equal(deniedResponse.headers.get("x-powered-by"),null);
    pass("Security headers on authentication errors");
    const jwt = (await import("jsonwebtoken")).default;
    for (const [subject,version] of [["not-a-uuid",0],[a.id,-1]]) {
        const invalid = jwt.sign({version},process.env.JWT_SECRET,{subject,expiresIn:"1h",algorithm:"HS256",issuer:"campuscore-api",audience:"campuscore-client"});
        await api("GET","/api/auth/me",401,invalid);
    }
    const badOrigin = await fetch(base + "/api/health",{headers:{Origin:"https://untrusted.example.invalid"}});
    assert.equal(badOrigin.headers.get("access-control-allow-origin"),null);
    pass("Untrusted CORS origin receives no access header");
    await assert.rejects(prisma.$executeRaw`UPDATE campuscore.notifications SET email_attempts=-1 WHERE user_id=${a.id}::uuid`);
    pass("Database rejects negative notification attempts");
    await assert.rejects(prisma.$executeRaw`UPDATE campuscore.users SET token_version=-1 WHERE id=${a.id}::uuid`);
    pass("Database rejects negative token versions");
    console.log(`\nALL ${passed} REGRESSION CHECKS PASSED`);


} catch (error) {

    console.error("REGRESSION TEST FAILURE:", error);
    process.exitCode = 1;

} finally {

    async function retryStorage(label, operation) {

        const maxAttempts = 4;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {

            try {

                const result = await operation();

                if (result.error) throw result.error;

                return result;

            } catch (error) {

                console.error(
                    `${label}: attempt ${attempt}/${maxAttempts} failed`,
                    error.message
                );

                if (attempt === maxAttempts) throw error;

                await new Promise(resolve =>
                    setTimeout(resolve, attempt * 3000)
                );
            }
        }
    }

    try {

        // Cleanup only random test-user storage folders.
        for (const owner of owners) {

            try {

                const { data } = await retryStorage(
                    "Storage list",
                    () => storage.list(owner)
                );

                const paths = (data ?? [])
                    .map(file => `${owner}/${file.name}`);

                if (paths.length) {

                    await retryStorage(
                        "Storage remove",
                        () => storage.remove(paths)
                    );
                }

                console.log(`Cleanup completed: ${owner}`);

            } catch (error) {

                console.error("STORAGE CLEANUP FAILURE:", owner, error);
                process.exitCode = 1;
            }
        }

    } finally {

        try {

            if (server) {
                server.closeAllConnections();
                await new Promise(resolve => server.close(resolve));
            }

        } finally {

            await disconnectDatabase();
        }
    }
}