import bcrypt from "bcryptjs";
import { prisma } from "../config/database.js";
import type { RegisterInput } from "../validators/auth.validator.js";
export async function registerUser(data: RegisterInput, actorId: string, collegeId: string) {
  const passwordHash = await bcrypt.hash(data.password,12);
  return prisma.$transaction(async tx => {
    const user = await tx.users.create({data:{username:data.username,email:data.email,password_hash:passwordHash,active:true},select:{id:true,username:true,email:true}});
    await tx.memberships.create({data:{college_id:collegeId,user_id:user.id,role:data.role}});
    await tx.$executeRaw`INSERT INTO campuscore.account_audit(actor_id,target_id,action) VALUES (${actorId}::uuid,${user.id}::uuid,'account.created')`;
    return {...user,role:data.role};
  });
}
