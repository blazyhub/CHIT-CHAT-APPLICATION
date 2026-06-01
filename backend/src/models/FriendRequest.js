import { randomUUID } from "crypto";
import db from "../database/db.js";

// ---------- row → JS object ----------
const mapRequest = (row) => {
  if (!row) return null;

  const req = {
    _id: row.id,
    id: row.id,
    sender: row.sender_id,
    recipient: row.recipient_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  // instance method – mirrors Mongoose's .save()
  req.save = function () {
    db.prepare(
      `UPDATE friend_requests
          SET status = ?, updated_at = datetime('now')
        WHERE id = ?`
    ).run(this.status, this.id);
  };

  return req;
};

// ---------- FriendRequest model ----------
class FriendRequest {
  /** Create a new friend request */
  static create({ sender, recipient }) {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO friend_requests (id, sender_id, recipient_id) VALUES (?, ?, ?)`
    ).run(id, sender, recipient);
    return FriendRequest.findById(id);
  }

  /** Find by primary key */
  static findById(id) {
    const row = db
      .prepare("SELECT * FROM friend_requests WHERE id = ?")
      .get(id);
    return mapRequest(row);
  }

  /** Check for existing request in either direction */
  static findOne({ senderId, recipientId }) {
    const row = db
      .prepare(
        `SELECT * FROM friend_requests
          WHERE (sender_id = ? AND recipient_id = ?)
             OR (sender_id = ? AND recipient_id = ?)
          LIMIT 1`
      )
      .get(senderId, recipientId, recipientId, senderId);
    return mapRequest(row);
  }

  /** Incoming pending requests with sender profile data */
  static findIncoming(recipientId) {
    const rows = db
      .prepare(
        `SELECT fr.*,
                u.id            AS sender_user_id,
                u.full_name,
                u.profile_pic,
                u.native_language,
                u.learning_language
           FROM friend_requests fr
           JOIN users u ON u.id = fr.sender_id
          WHERE fr.recipient_id = ?
            AND fr.status = 'pending'`
      )
      .all(recipientId);

    return rows.map((row) => ({
      _id: row.id,
      id: row.id,
      sender: {
        _id: row.sender_user_id,
        id: row.sender_user_id,
        fullName: row.full_name,
        profilePic: row.profile_pic,
        nativeLanguage: row.native_language,
        learningLanguage: row.learning_language,
      },
      recipient: row.recipient_id,
      status: row.status,
    }));
  }

  /** Accepted requests user sent, with recipient profile data */
  static findAccepted(senderId) {
    const rows = db
      .prepare(
        `SELECT fr.*,
                u.id AS recipient_user_id,
                u.full_name,
                u.profile_pic
           FROM friend_requests fr
           JOIN users u ON u.id = fr.recipient_id
          WHERE fr.sender_id = ?
            AND fr.status = 'accepted'`
      )
      .all(senderId);

    return rows.map((row) => ({
      _id: row.id,
      id: row.id,
      sender: row.sender_id,
      recipient: {
        _id: row.recipient_user_id,
        id: row.recipient_user_id,
        fullName: row.full_name,
        profilePic: row.profile_pic,
      },
      status: row.status,
    }));
  }

  /** Outgoing pending requests with recipient profile data */
  static findOutgoing(senderId) {
    const rows = db
      .prepare(
        `SELECT fr.*,
                u.id            AS recipient_user_id,
                u.full_name,
                u.profile_pic,
                u.native_language,
                u.learning_language
           FROM friend_requests fr
           JOIN users u ON u.id = fr.recipient_id
          WHERE fr.sender_id = ?
            AND fr.status = 'pending'`
      )
      .all(senderId);

    return rows.map((row) => ({
      _id: row.id,
      id: row.id,
      sender: row.sender_id,
      recipient: {
        _id: row.recipient_user_id,
        id: row.recipient_user_id,
        fullName: row.full_name,
        profilePic: row.profile_pic,
        nativeLanguage: row.native_language,
        learningLanguage: row.learning_language,
      },
      status: row.status,
    }));
  }
}

export default FriendRequest;
