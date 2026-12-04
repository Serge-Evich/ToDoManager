import { PrismaClient } from '@prisma/client';
declare const app: import("express-serve-static-core").Express;
declare const prisma: PrismaClient<import(".prisma/client").Prisma.PrismaClientOptions, never, import("@prisma/client/runtime/library").DefaultArgs>;
declare const wss: import("ws").Server<typeof import("ws"), typeof import("node:http").IncomingMessage>;
export { app, prisma, wss };
//# sourceMappingURL=index.d.ts.map