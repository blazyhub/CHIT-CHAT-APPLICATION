import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import db from "../database/db.js";

// ---------- row → JS object ----------
const mapUser = (row, { excludePassword = false } = {}) => {
  if (!row) return null;

  const user = {
    _id: row.id,
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    password: excludePassword ? undefined : row.password,
    bio: row.bio,
    profilePic: row.profile_pic,
    nativeLanguage: row.native_language,
    learningLanguage: row.learning_language,
    location: row.location,
    isOnboarded: row.is_onboarded === 1,
    friends: [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  // instance method – mirrors Mongoose's matchPassword
  user.matchPassword = async (entered) =>
    bcrypt.compare(entered, row.password);

  return user;
};

// ---------- User model ----------
class User {
  /** Find by email */
  static findOne({ email }) {
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    return mapUser(row);
  }

  /** Find by id and attach friends array */
  static findById(id, { excludePassword = false } = {}) {
    const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    const user = mapUser(row, { excludePassword });
    if (!user) return null;

    const friendRows = db
      .prepare("SELECT friend_id FROM friends WHERE user_id = ?")
      .all(id);
    user.friends = friendRows.map((r) => r.friend_id);
    return user;
  }

  /** Create user (hashes password) */
  static async create({
    fullName,
    email,
    password,
    profilePic = "",
    bio = "",
    nativeLanguage = "",
    learningLanguage = "",
    location = "",
    isOnboarded = false,
  }) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const id = randomUUID();

    db.prepare(
      `INSERT INTO users
         (id, full_name, email, password, profile_pic, bio,
          native_language, learning_language, location, is_onboarded)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      fullName,
      email,
      hashedPassword,
      profilePic,
      bio,
      nativeLanguage,
      learningLanguage,
      location,
      isOnboarded ? 1 : 0
    );

    return User.findById(id);
  }

  /** Update fields by id and return updated row */
  static findByIdAndUpdate(id, update = {}) {
    const colMap = {
      fullName: "full_name",
      bio: "bio",
      profilePic: "profile_pic",
      nativeLanguage: "native_language",
      learningLanguage: "learning_language",
      location: "location",
      isOnboarded: "is_onboarded",
    };

    const parts = [];
    const values = [];

    for (const [key, col] of Object.entries(colMap)) {
      if (update[key] !== undefined) {
        parts.push(`${col} = ?`);
        // SQLite stores booleans as integers
        values.push(key === "isOnboarded" ? (update[key] ? 1 : 0) : update[key]);
      }
    }

    if (parts.length === 0) return User.findById(id);

    parts.push(`updated_at = datetime('now')`);
    values.push(id);

    db.prepare(`UPDATE users SET ${parts.join(", ")} WHERE id = ?`).run(
      ...values
    );

    return User.findById(id);
  }

  /** Recommended users: not self, not already a friend, onboarded */
  static findRecommended(currentUserId, friendIds = []) {
    if (friendIds.length === 0) {
      const rows = db
        .prepare(
          "SELECT * FROM users WHERE id != ? AND is_onboarded = 1"
        )
        .all(currentUserId);
      return rows.map((r) => mapUser(r));
    }

    // SQLite doesn't support arrays in IN clauses natively, build placeholders
    const placeholders = friendIds.map(() => "?").join(", ");
    const rows = db
      .prepare(
        `SELECT * FROM users
          WHERE id != ?
            AND is_onboarded = 1
            AND id NOT IN (${placeholders})`
      )
      .all(currentUserId, ...friendIds);

    return rows.map((r) => mapUser(r));
  }

  /** Return friends list with profile data */
  static getFriendsPopulated(userId) {
    const rows = db
      .prepare(
        `SELECT u.id, u.full_name, u.profile_pic, u.native_language, u.learning_language
           FROM users u
           JOIN friends f ON u.id = f.friend_id
          WHERE f.user_id = ?`
      )
      .all(userId);

    return rows.map((row) => ({
      _id: row.id,
      id: row.id,
      fullName: row.full_name,
      profilePic: row.profile_pic,
      nativeLanguage: row.native_language,
      learningLanguage: row.learning_language,
    }));
  }

  /** Create mutual friendship rows */
  static addFriend(userAId, userBId) {
    const stmt = db.prepare(
      "INSERT OR IGNORE INTO friends (user_id, friend_id) VALUES (?, ?)"
    );
    stmt.run(userAId, userBId);
    stmt.run(userBId, userAId);
  }
}

export default User;
