import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";
const router=Router();
router.use(authenticate);
const uuid=z.uuid();
const status=z.enum(["pending","approved","rejected","cancelled"]);
const kind=z.enum(["leave","medical_leave","bonafide","certificate"]);
const create=z.object({kind,reason:z.string().trim().min(1).max(5000),from_date:z.iso.date().optional(),to_date:z.iso.date().optional()}).strict().refine(v=>["leave","medical_leave"].includes(v.kind)?!!v.from_date&&!!v.to_date&&v.from_date<=v.to_date:!v.from_date&&!v.to_date);
router.post("/",async(req,res)=>{
 const {role,userId:user_id,collegeId:college_id}=res.locals;
 if(!["student","faculty"].includes(role))return res.status(403).json({success:false,message:"Applicant role required"});
 const v=create.parse(req.body);
 const item=await prisma.academic_requests.create({data:{...v,role,user_id,college_id,from_date:v.from_date?new Date(v.from_date):null,to_date:v.to_date?new Date(v.to_date):null}});
 res.status(201).json({success:true,item});
});
router.get("/",async(req,res)=>{
 const q=z.object({status:status.optional(),kind:kind.optional(),page:z.coerce.number().int().min(1).max(100000).default(1),limit:z.coerce.number().int().min(1).max(100).default(20)}).strict().parse(req.query);
 const where={college_id:res.locals.collegeId,...(res.locals.role==="admin"?{}:{user_id:res.locals.userId}),...(q.status?{status:q.status}:{}),...(q.kind?{kind:q.kind}:{})};
 const [items,total]=await prisma.$transaction([prisma.academic_requests.findMany({where,orderBy:[{created_at:"desc"},{id:"desc"}],skip:(q.page-1)*q.limit,take:q.limit}),prisma.academic_requests.count({where})]);
 res.set("Cache-Control","no-store").json({success:true,items,pagination:{page:q.page,limit:q.limit,total}});
});
router.patch("/:id/decision",requireAdmin,async(req,res)=>{
 const id=uuid.parse(req.params.id);const v=z.object({status:z.enum(["approved","rejected"]),remarks:z.string().trim().min(1).max(5000)}).strict().parse(req.body);
 const where={id,college_id:res.locals.collegeId};
 const result=await prisma.$transaction(async tx=>{
  const changed=await tx.academic_requests.updateMany({where:{...where,status:"pending"},data:{...v,reviewer_id:res.locals.userId,decided_at:new Date()}});
  if(changed.count){const item=await tx.academic_requests.findFirstOrThrow({where});await tx.notifications.create({data:{college_id:item.college_id,user_id:item.user_id,role:item.role,title:"Academic request "+v.status,body:v.remarks,kind:"request"}});}
  return changed;
 });
 if(!result.count){const exists=await prisma.academic_requests.findFirst({where});return res.status(exists?409:404).json({success:false,message:exists?"Request already closed":"Request not found"});}
 res.json({success:true,item:await prisma.academic_requests.findFirstOrThrow({where})});
});
router.patch("/:id/cancel",async(req,res)=>{
 const id=uuid.parse(req.params.id);const where={id,college_id:res.locals.collegeId,user_id:res.locals.userId};
 const result=await prisma.academic_requests.updateMany({where:{...where,status:"pending"},data:{status:"cancelled"}});
 if(!result.count){const exists=await prisma.academic_requests.findFirst({where});return res.status(exists?409:404).json({success:false,message:exists?"Request already closed":"Request not found"});}
 res.status(204).end();
});
export default router;
