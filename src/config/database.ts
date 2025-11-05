import * as SQLite from "expo-sqlite";
import { Platform } from "react-native";

/**
 * SQLite database for offline storage:
 * - Offline packs (downloaded trek data: map images, coordinates, tips)
 * - Store-and-forward queue (pending alerts to send when network returns)
 * - User preferences cached locally
 *
 * Note: For production, consider encrypting sensitive data in SQLite.
 * expo-sqlite does not support encryption by default. For sensitive data,
 * use MMKV encryption or a third-party encrypted SQLite solution.
 */
const dbName = "parvatguard.db";

// Open database (only on native platforms)
// Note: SQLite is not available on web platform
export const db =
  Platform.OS !== "web" ? SQLite.openDatabase(dbName) : (null as any);

/**
 * Initialize database tables
 * Run this on app startup to ensure tables exist
 * Note: SQLite is not available on web platform
 */
export function initializeDatabase(): Promise<void> {
  // SQLite is not available on web
  if (Platform.OS === "web") {
    console.warn("SQLite is not available on web platform");
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        // Offline packs table - stores downloaded trek packs
        tx.executeSql(
          `CREATE TABLE IF NOT EXISTS offline_packs (
            id TEXT PRIMARY KEY,
            trip_id TEXT NOT NULL,
            name TEXT NOT NULL,
            version TEXT,
            map_image_path TEXT,
            start_lat REAL,
            start_lng REAL,
            end_lat REAL,
            end_lng REAL,
            path_coordinates TEXT,
            tips TEXT,
            waypoints TEXT,
            gallery_paths TEXT,
            guide_text TEXT,
            offline_advisory TEXT,
            pack_size_bytes INTEGER,
            downloaded_at INTEGER,
            checksum TEXT
          )`,
          [],
          () => {},
          (_, error) => {
            console.error("Error creating offline_packs table:", error);
            return false;
          }
        );

        // Attempt to add new columns for upgrades (ignore errors if they already exist)
        const addColumn = (sql: string) =>
          tx.executeSql(
            sql,
            [],
            () => {},
            () => false
          );
        addColumn("ALTER TABLE offline_packs ADD COLUMN waypoints TEXT");
        addColumn("ALTER TABLE offline_packs ADD COLUMN gallery_paths TEXT");
        addColumn("ALTER TABLE offline_packs ADD COLUMN guide_text TEXT");
        addColumn("ALTER TABLE offline_packs ADD COLUMN offline_advisory TEXT");

        // Store-and-forward queue table
        // When offline, alerts are queued here and retried via expo-background-fetch
        tx.executeSql(
          `CREATE TABLE IF NOT EXISTS alert_queue (
            id TEXT PRIMARY KEY,
            type TEXT NOT NULL,
            payload TEXT NOT NULL,
            delivery_method TEXT,
            retry_count INTEGER DEFAULT 0,
            max_retries INTEGER DEFAULT 5,
            status TEXT DEFAULT 'pending',
            created_at INTEGER NOT NULL,
            last_retry_at INTEGER,
            error_message TEXT
          )`,
          [],
          () => {},
          (_, error) => {
            console.error("Error creating alert_queue table:", error);
            return false;
          }
        );

        // Location history (optional, for debugging path validation)
        tx.executeSql(
          `CREATE TABLE IF NOT EXISTS location_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            timestamp INTEGER NOT NULL,
            trip_id TEXT
          )`,
          [],
          () => {},
          (_, error) => {
            console.error("Error creating location_history table:", error);
            return false;
          }
        );
      },
      (error) => {
        if (error) {
          console.error("Database initialization error:", error);
          reject(error);
        } else {
          resolve();
        }
      }
    );
  });
}

/**
 * Helper to execute SQL queries
 */
export function executeQuery<T = any>(
  sql: string,
  params: any[] = []
): Promise<T[]> {
  // SQLite is not available on web
  if (Platform.OS === "web") {
    console.warn("SQLite is not available on web platform");
    return Promise.resolve([]);
  }

  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          sql,
          params,
          (_, { rows }) => {
            const results: T[] = [];
            for (let i = 0; i < rows.length; i++) {
              results.push(rows.item(i) as T);
            }
            resolve(results);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      },
      (error) => {
        if (error) {
          reject(error);
        }
      }
    );
  });
}

/**
 * Helper to execute write operations
 */
export function executeWrite(sql: string, params: any[] = []): Promise<number> {
  // SQLite is not available on web
  if (Platform.OS === "web") {
    console.warn("SQLite is not available on web platform");
    return Promise.resolve(0);
  }

  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          sql,
          params,
          (_, result) => {
            resolve(result.insertId || result.rowsAffected);
          },
          (_, error) => {
            reject(error);
            return false;
          }
        );
      },
      (error) => {
        if (error) {
          reject(error);
        }
      }
    );
  });
}
