import { Router } from "express";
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
      if(!target) return false;
      await tx.users.update({where:{id:id.data},data:{active:input.data.active,token_version:{increment:1}}});
      await tx.$executeRaw`INSERT INTO campuscore.account_audit(actor_id,target_id,action) VALUES (${actor}::uuid,${id.data}::uuid,${input.data.active ? 'account.enabled' : 'account.disabled'})`;
      return true;
    });
    if(!changed) {res.status(404).json({success:false,message:"Account not found"});return;}
    res.status(204).end();
  } catch(e) {next(e);}
});
export default router;
