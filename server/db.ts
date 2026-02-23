import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, processedFiles, InsertProcessedFile, processingTasks, InsertProcessingTask } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createProcessedFile(file: InsertProcessedFile) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(processedFiles).values(file);
  return result;
}

export async function getProcessedFilesByUserId(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.select().from(processedFiles).where(eq(processedFiles.userId, userId)).orderBy((t) => t.createdAt);
}

export async function getProcessedFileById(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(processedFiles).where(eq(processedFiles.id, id)).limit(1);
  return result[0];
}

export async function updateProcessedFile(id: number, updates: Partial<InsertProcessedFile>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.update(processedFiles).set(updates).where(eq(processedFiles.id, id));
}

export async function deleteProcessedFile(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.delete(processedFiles).where(eq(processedFiles.id, id));
}

export async function createProcessingTask(task: InsertProcessingTask) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.insert(processingTasks).values(task);
}

export async function getProcessingTaskByFileId(fileId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(processingTasks).where(eq(processingTasks.fileId, fileId)).limit(1);
  return result[0];
}

export async function updateProcessingTask(id: number, updates: Partial<InsertProcessingTask>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return db.update(processingTasks).set(updates).where(eq(processingTasks.id, id));
}

export { processedFiles, processingTasks };
