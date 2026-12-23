import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";
const router = Router();
router.use(authenticate);
const password = z.string().min(12).refine(v => Buffer.byteLength(v,"utf8") <= 72);
router.patch("/password", async (req,res,next) => {
  try {
    const input = z.object({current:z.string().min(1).max(72),password}).strict().safeParse(req.body);
    if(!input.success) { res.status(400).json({success:false,message:"Invalid password input"}); return; }
    const id = res.locals.userId as string;
    const user = await prisma.users.findUniqueOrThrow({where:{id}});
    if(!await bcrypt.compare(input.data.current,user.password_hash)) { res.status(401).json({success:false,message:"Invalid password"}); return; }
    const hash = await bcrypt.hash(input.data.password,12);
    const changed = await prisma.$transaction(async tx => {
      const result = await tx.users.updateMany({where:{id,active:true,token_version:user.token_version},data:{password_hash:hash,token_version:{increment:1}}});
      if(result.count) await tx.$executeRaw`INSERT INTO campuscore.account_audit(actor_id,target_id,action) VALUES (${id}::uuid,${id}::uuid,'password.changed')`;
      return result.count;
    });
    if(!changed) {res.status(409).json({success:false,message:"Account changed; retry"});return;}
    res.status(204).end();
  } catch(e) { next(e); }
});
router.patch("/:id/status", requireAdmin, async(req,res,next) => {
  try {
    const id = z.uuid().safeParse(req.params.id);
    const input = z.object({active:z.boolean()}).strict().safeParse(req.body);
    if(!id.success || !input.success) {res.status(400).json({success:false,message:"Invalid input"});return;}
    const actor = res.locals.userId as string;
    const college = res.locals.collegeId as string;
    const changed = await prisma.$transaction(async tx => {
      const target = await tx.memberships.findFirst({where:{college_id:college,user_id:id.data,role:{in:["faculty","student"]}}});
      if(!target || await tx.memberships.count({where:{user_id:id.data}})!==1) return false;
      if(await tx.users.findFirst({where:{id:id.data,archived_at:{not:null}}})) return false;
      await tx.users.update({where:{id:id.data},data:{active:input.data.active,token_version:{increment:1}}});
      await tx.$executeRaw`INSERT INTO campuscore.account_audit(actor_id,target_id,action) VALUES (${actor}::uuid,${id.data}::uuid,${input.data.active ? 'account.enabled' : 'account.disabled'})`;
      return true;
    },{isolationLevel:"Serializable"});
    if(!changed) {res.status(404).json({success:false,message:"Account not found"});return;}
    res.status(204).end();
  } catch(e) {next(e);}
});

// Account and academic profile are committed together.
const identity = {username:z.string().trim().min(3).max(50),email:z.string().trim().toLowerCase().max(254).email(),password};
const number = z.string().trim().min(1).max(60);
const onboarding = z.discriminatedUnion("role",[
 z.object({...identity,role:z.literal("faculty"),department_id:z.uuid(),employee_number:number}).strict(),
 z.object({...identity,role:z.literal("student"),division_id:z.uuid(),enrollment_number:number}).strict(),
 z.object({...identity,role:z.literal("admin"),current:z.string().min(1).max(72)}).strict()
]);
router.post("/onboard", requireAdmin, rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:true,legacyHeaders:false}), async(req,res,next)=>{
 try {
  const data=onboarding.parse(req.body);
  const actor=res.locals.userId as string;
  const college=res.locals.collegeId as string;
  if(data.role==="admin") {
   const existing=await prisma.users.findUniqueOrThrow({where:{id:actor}});
   if(!await bcrypt.compare(data.current,existing.password_hash)){res.status(401).json({success:false,message:"Invalid password"});return;}
  }
  const hash=await bcrypt.hash(data.password,12);
  const user=await prisma.$transaction(async tx=>{
   if(data.role==="faculty" && !await tx.departments.findFirst({where:{id:data.department_id,college_id:college}})) return null;
   if(data.role==="student" && !await tx.divisions.findFirst({where:{id:data.division_id,college_id:college}})) return null;
   const u=await tx.users.create({data:{username:data.username,email:data.email,password_hash:hash,active:true},select:{id:true,username:true,email:true}});
   await tx.memberships.create({data:{college_id:college,user_id:u.id,role:data.role}});
   if(data.role==="faculty") await tx.faculty_profiles.create({data:{user_id:u.id,college_id:college,department_id:data.department_id,employee_number:data.employee_number}});
   if(data.role==="student") await tx.student_profiles.create({data:{user_id:u.id,college_id:college,division_id:data.division_id,enrollment_number:data.enrollment_number}});
   await tx.$executeRaw`INSERT INTO campuscore.account_audit(actor_id,target_id,action) VALUES (${actor}::uuid,${u.id}::uuid,'account.created')`;
   return {...u,role:data.role};
  });
  if(!user){res.status(400).json({success:false,message:"Invalid department or division"});return;}
  res.status(201).json({success:true,user});
 }catch(e){next(e);}
});
router.get("/",requireAdmin,async(req,res,next)=>{
 try{
  const q=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),limit:z.coerce.number().int().min(1).max(100).default(20),search:z.string().trim().max(120).default("")}).strict().parse(req.query);
  const where={college_id:res.locals.collegeId as string,users:{OR:[{username:{contains:q.search,mode:"insensitive" as const}},{email:{contains:q.search,mode:"insensitive" as const}}]}};
  const [rows,total]=await prisma.$transaction([prisma.memberships.findMany({where,orderBy:{user_id:"asc"},skip:(q.page-1)*q.limit,take:q.limit,select:{role:true,users:{select:{id:true,username:true,email:true,active:true,archived_at:true}}}}),prisma.memberships.count({where})]);
  res.json({success:true,items:rows.map(r=>({...r.users,role:r.role})),pagination:{page:q.page,limit:q.limit,total}});
 }catch(e){next(e);}
});

router.patch("/:id/reset-password", requireAdmin, rateLimit({windowMs:15*60*1000,limit:10,standardHeaders:true,legacyHeaders:false}), async(req,res,next)=>{
 try {
  const id=z.uuid().parse(req.params.id);
  const data=z.object({current:z.string().min(1).max(72),password}).strict().parse(req.body);
  const actor=res.locals.userId as string;
  const college=res.locals.collegeId as string;
  const admin=await prisma.users.findUniqueOrThrow({where:{id:actor}});
  if(!await bcrypt.compare(data.current,admin.password_hash)){res.status(401).json({success:false,message:"Invalid password"});return;}
  const hash=await bcrypt.hash(data.password,12);
  const changed=await prisma.$transaction(async tx=>{
   const target=await tx.memberships.findFirst({where:{college_id:college,user_id:id,role:{in:["faculty","student"]}}});
   if(!target || id===actor || await tx.memberships.count({where:{user_id:id}})!==1) return false;
   const verified=await tx.users.findFirst({where:{id:actor,active:true,token_version:admin.token_version}});
   if(!verified) return false;
   await tx.users.update({where:{id},data:{password_hash:hash,token_version:{increment:1}}});
   await tx.$executeRaw`INSERT INTO campuscore.account_audit(actor_id,target_id,action) VALUES (${actor}::uuid,${id}::uuid,'password.admin_reset')`;
   return true;
  },{isolationLevel:"Serializable"});
  if(!changed){res.status(404).json({success:false,message:"Account not found or unavailable"});return;}
  res.status(204).end();
 }catch(e){next(e);}
});


router.patch("/:id/lifecycle",requireAdmin,async(req,res,next)=>{
 try {
  const id=z.uuid().parse(req.params.id);
  const {action}=z.object({action:z.enum(["archive","restore","delete"])}).strict().parse(req.body);
  const actor=res.locals.userId as string, college=res.locals.collegeId as string;
  const result=await prisma.$transaction(async tx=>{
   const target=await tx.memberships.findFirst({where:{college_id:college,user_id:id,role:{in:["student","faculty"]}}});
   if(!target || id===actor || await tx.memberships.count({where:{user_id:id}})!==1) return 404;
   const user=await tx.users.findUniqueOrThrow({where:{id}});
   if(action==="archive" && user.archived_at || action!=="archive" && !user.archived_at) return 409;
   if(action==="delete") {
    // Explicit history checks, plus remaining database foreign keys as a final guard.
    const linked=await tx.$queryRaw<{linked:boolean}[]>`SELECT EXISTS(SELECT 1 FROM campuscore.classes WHERE faculty_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.enrollments WHERE student_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.attendance WHERE student_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.personal_subjects WHERE owner_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.tasks WHERE owner_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.study_files WHERE owner_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.submissions WHERE student_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.study_materials WHERE owner_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.exam_marks WHERE student_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.academic_requests WHERE user_id=${id}::uuid OR reviewer_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.notifications WHERE user_id=${id}::uuid UNION ALL SELECT 1 FROM campuscore.exam_mark_corrections WHERE student_id=${id}::uuid OR actor_id=${id}::uuid) AS linked`;
    if(linked[0]?.linked!==false) return 409;
    await tx.student_profiles.deleteMany({where:{user_id:id,college_id:college}});
    await tx.faculty_profiles.deleteMany({where:{user_id:id,college_id:college}});
    await tx.memberships.deleteMany({where:{user_id:id,college_id:college}});
    await tx.users.delete({where:{id}});
   } else await tx.users.update({where:{id},data:{active:false,archived_at:action==="archive"?new Date():null,token_version:{increment:1}}});
   await tx.$executeRaw`INSERT INTO campuscore.account_audit(actor_id,target_id,action) VALUES (${actor}::uuid,${id}::uuid,${"account."+action})`;
   return 204;
  },{isolationLevel:"Serializable"});
  if(result===204){res.status(204).end();return;}
  res.status(result).json({success:false,message:result===404?"Account not found":"Account state or linked history prevents this action"});
 }catch(e){next(e);}
});

export default router;
