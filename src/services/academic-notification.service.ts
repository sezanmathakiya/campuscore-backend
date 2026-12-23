import { prisma } from "../config/database.js";
import { sendAcademicNotification } from "./email.service.js";

// Generate idempotent alerts only for current enrollments and active accounts.
export async function queueAcademicAlerts(now = new Date()) {
 return prisma.$executeRaw`
 INSERT INTO campuscore.notifications(college_id,user_id,role,title,body,kind,event_key)
 SELECT e.college_id,e.student_id,'student',q.title,q.body,q.kind,q.event_key || ':' || e.student_id::text
 FROM campuscore.enrollments e JOIN campuscore.users u ON u.id=e.student_id AND u.active
 JOIN campuscore.classes c ON c.id=e.class_id
 LEFT JOIN campuscore.divisions d ON d.id=c.division_id
 LEFT JOIN campuscore.semesters sem ON sem.id=d.semester_id
 LEFT JOIN campuscore.academic_years y ON y.id=sem.year_id
 JOIN LATERAL (
 SELECT 'Assignment deadline' AS title, a.title AS body,'assignment' AS kind,'assignment:'||a.id::text||':'||extract(epoch FROM a.due_at)::text AS event_key
 FROM campuscore.assignments a WHERE a.class_id=e.class_id AND a.archived_at IS NULL AND c.archived_at IS NULL AND y.archived_at IS NULL AND a.due_at>${now} AND a.due_at<=${now}::timestamptz+interval '24 hours'
 AND NOT EXISTS(SELECT 1 FROM campuscore.submissions s WHERE s.assignment_id=a.id AND s.student_id=e.student_id)
 UNION ALL
 SELECT 'Upcoming exam',x.title,'exam','exam:'||x.id::text FROM campuscore.exams x WHERE x.class_id=e.class_id AND c.archived_at IS NULL AND y.archived_at IS NULL AND x.starts_at>${now} AND x.starts_at<=${now}::timestamptz+interval '7 days'
 UNION ALL
 SELECT 'Result published',x.title,'result','result:'||x.id::text FROM campuscore.exams x WHERE x.class_id=e.class_id AND x.published_at>=${now}::timestamptz-interval '7 days' AND x.published_at<=${now}
 UNION ALL
 SELECT 'Low attendance','Your recorded subject attendance is below 75%.','attendance','attendance:'||e.class_id::text||':'||to_char(${now}::timestamptz AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD')
 FROM campuscore.attendance a WHERE a.class_id=e.class_id AND a.student_id=e.student_id
 HAVING count(*)>0 AND count(*) FILTER(WHERE a.present)*100<count(*)*75
 ) q ON TRUE
 ON CONFLICT(event_key) DO NOTHING`;
}

type Sender = (input:{email:string;title:string;body:string})=>Promise<{accepted:unknown[]}>;
export async function deliverAcademicNotifications(sender:Sender=sendAcademicNotification, now=new Date()) {
 const candidates=await prisma.notifications.findMany({where:{email_sent_at:null,email_attempts:{lt:5},email_retry_at:{lte:now}},orderBy:{email_retry_at:"asc"},take:25});
 let sent=0,failed=0;
 for(const item of candidates){
  const lease=new Date(now.getTime()+15*60000);
  const claim=await prisma.notifications.updateMany({where:{id:item.id,email_attempts:item.email_attempts,email_sent_at:null,email_retry_at:{lte:now}},data:{email_attempts:{increment:1},email_retry_at:lease}});
  if(!claim.count)continue;
  const member=await prisma.memberships.findFirst({where:{college_id:item.college_id,user_id:item.user_id,role:item.role,users:{active:true}},include:{users:true}});
  if(!member){await prisma.notifications.updateMany({where:{id:item.id,email_retry_at:lease},data:{email_attempts:5}});continue;}
  try{
   const result=await sender({email:member.users.email,title:item.title,body:item.kind==="request"?"Your academic request has been updated. Sign in to view details.":item.body});
   if(!result.accepted.length)throw new Error("Email not accepted");
   await prisma.notifications.updateMany({where:{id:item.id,email_retry_at:lease},data:{email_sent_at:new Date()}});sent++;
  }catch{failed++;}
 }
 return {sent,failed};
}
