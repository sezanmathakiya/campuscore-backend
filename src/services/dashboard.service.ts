import { prisma } from "../config/database.js";
import { Prisma } from "../generated/prisma/client.js";

export const dashboard = {

  async overview(owner: string) {

    const now = new Date();

    const where = { owner_id: owner };

    const [
      totalSubjects,
      totalTasks,
      pending,
      inProgress,
      completed,
      overdue,
      priorities
    ] = await prisma.$transaction([

      prisma.personal_subjects.count({ where }),

      prisma.tasks.count({ where }),

      prisma.tasks.count({
        where: { ...where, status: "pending" }
      }),

      prisma.tasks.count({
        where: { ...where, status: "in-progress" }
      }),

      prisma.tasks.count({
        where: { ...where, status: "completed" }
      }),

      prisma.tasks.count({
        where: {
          ...where,
          status: { not: "completed" },
          due_date: { lt: now }
        }
      }),

      prisma.tasks.groupBy({
        by: ["priority"],
        where,
        _count: { _all: true }
      })

    ], {
      isolationLevel:
        Prisma.TransactionIsolationLevel.RepeatableRead
    });

    const priorityCounts = {
      low: 0,
      medium: 0,
      high: 0
    };

    for (const row of priorities) {
      if (
        row.priority === "low" ||
        row.priority === "medium" ||
        row.priority === "high"
      ) {
        priorityCounts[row.priority] = row._count._all;
      }
    }

    return {
      totalSubjects,
      totalTasks,
      pending,
      inProgress,
      completed,
      overdue,
      completionRate: totalTasks === 0
        ? 0
        : Math.round(completed / totalTasks * 100),
      priorityCounts
    };
  },

  async subjects(owner: string) {

    const [subjects, counts] = await prisma.$transaction([

      prisma.personal_subjects.findMany({
        where: { owner_id: owner },
        select: {
          id: true,
          name: true
        },
        orderBy: { name: "asc" }
      }),

      prisma.tasks.groupBy({
        by: ["subject_id", "status"],
        where: { owner_id: owner },
        _count: { _all: true }
      })

    ], {
      isolationLevel:
        Prisma.TransactionIsolationLevel.RepeatableRead
    });

    const grouped = new Map<
      string,
      {
        total: number;
        completed: number;
        pending: number;
        inProgress: number;
      }
    >();

    for (const row of counts) {

      const stats = grouped.get(row.subject_id) ?? {
        total: 0,
        completed: 0,
        pending: 0,
        inProgress: 0
      };

      stats.total += row._count._all;

      if (row.status === "completed") {
        stats.completed += row._count._all;
      }

      if (row.status === "pending") {
        stats.pending += row._count._all;
      }

      if (row.status === "in-progress") {
        stats.inProgress += row._count._all;
      }

      grouped.set(row.subject_id, stats);
    }

    return subjects.map(subject => {

      const stats = grouped.get(subject.id) ?? {
        total: 0,
        completed: 0,
        pending: 0,
        inProgress: 0
      };

      return {
        ...subject,
        ...stats,
        progress: stats.total === 0
          ? 0
          : Math.round(
              stats.completed / stats.total * 100
            )
      };
    });
  },

  async activity(owner: string) {

    const today = new Date();

    today.setUTCHours(0, 0, 0, 0);

    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - 6);

    const end = new Date(today);
    end.setUTCDate(end.getUTCDate() + 1);

    const rows = await prisma.$queryRaw<
      {
        day: string;
        created: number;
        completed: number;
      }[]
    >`
      SELECT
        day,
        SUM(created)::int AS created,
        SUM(completed)::int AS completed
      FROM (
        SELECT
          TO_CHAR(
            created_at AT TIME ZONE 'UTC',
            'YYYY-MM-DD'
          ) AS day,
          COUNT(*)::int AS created,
          0 AS completed
        FROM campuscore.tasks
        WHERE owner_id = ${owner}::uuid
          AND created_at >= ${start}
          AND created_at < ${end}
        GROUP BY 1

        UNION ALL

        SELECT
          TO_CHAR(
            completed_at AT TIME ZONE 'UTC',
            'YYYY-MM-DD'
          ) AS day,
          0 AS created,
          COUNT(*)::int AS completed
        FROM campuscore.tasks
        WHERE owner_id = ${owner}::uuid
          AND status = 'completed'
          AND completed_at >= ${start}
          AND completed_at < ${end}
        GROUP BY 1
      ) AS activity
      GROUP BY day
      ORDER BY day
    `;

    const lookup = new Map(
      rows.map(row => [row.day, row])
    );

    return Array.from({ length: 7 }, (_, i) => {

      const date = new Date(start);
      date.setUTCDate(date.getUTCDate() + i);

      const day = date.toISOString().slice(0, 10);

      return lookup.get(day) ?? {
        day,
        created: 0,
        completed: 0
      };
    });
  },

  async upcoming(owner: string) {

    const now = new Date();

    const end = new Date(
      now.getTime() + 7 * 24 * 60 * 60 * 1000
    );

    return prisma.tasks.findMany({
      where: {
        owner_id: owner,
        status: { not: "completed" },
        due_date: {
          gte: now,
          lte: end
        }
      },
      select: {
        id: true,
        subject_id: true,
        title: true,
        priority: true,
        status: true,
        due_date: true
      },
      orderBy: [
        { due_date: "asc" },
        { id: "asc" }
      ],
      take: 10
    });
  }
};
