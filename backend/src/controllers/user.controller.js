import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";

export async function getRecommendedUsers(req, res) {
  try {
    const currentUserId = req.user.id;

    // Use friend id-array already attached to req.user
    const friendIds = req.user.friends || [];

    const recommendedUsers = await User.findRecommended(currentUserId, friendIds);

    res.status(200).json(recommendedUsers);
  } catch (error) {
    console.log("Error in getRecommendedUsers controller:", error.message);
    res.status(500).json({ message: "Internal Error in Recommended Users" });
  }
}

export async function getMyFriends(req, res) {
  try {
    const friends = await User.getFriendsPopulated(req.user.id);
    res.status(200).json(friends);
  } catch (error) {
    console.log("Error in getMyFriends controller:", error.message);
    res.status(500).json({ message: "Internal Error in getMyFriends" });
  }
}

export async function sendFriendRequest(req, res) {
  try {
    const myId = req.user.id;
    const { id: recipientId } = req.params;

    // Prevent sending request to yourself
    if (myId === recipientId) {
      return res.status(400).json({
        message: "You cannot send a friend request to yourself!",
      });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: "Recipient not found" });
    }

    // Already friends?
    const myFriends = req.user.friends || [];
    if (myFriends.includes(recipientId)) {
      return res
        .status(400)
        .json({ message: "You are already friends with this user" });
    }

    // Existing request in either direction?
    const existingRequest = await FriendRequest.findOne({
      senderId: myId,
      recipientId,
    });
    if (existingRequest) {
      return res.status(400).json({
        message: "A friend request already exists between you and this user",
      });
    }

    const friendRequest = await FriendRequest.create({
      sender: myId,
      recipient: recipientId,
    });

    res.status(201).json(friendRequest);
  } catch (error) {
    console.log("Error in sendFriendRequest controller:", error.message);
    res.status(500).json({ message: "Internal Error in sendFriendRequest" });
  }
}

export async function acceptFriendRequest(req, res) {
  try {
    const { id: requestId } = req.params;

    const friendRequest = await FriendRequest.findById(requestId);
    if (!friendRequest) {
      return res.status(404).json({ message: "Request not found" });
    }

    // Only the recipient can accept
    if (friendRequest.recipient.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ message: "You are not authorised to accept this request" });
    }

    // Mark accepted
    friendRequest.status = "accepted";
    await friendRequest.save();

    // Create mutual friendship rows
    await User.addFriend(friendRequest.sender, friendRequest.recipient);

    res.status(200).json({ message: "Friend request accepted" });
  } catch (error) {
    console.log("Error in acceptFriendRequest controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function getFriendRequests(req, res) {
  try {
    const incomingReqs = await FriendRequest.findIncoming(req.user.id);
    const acceptedReqs = await FriendRequest.findAccepted(req.user.id);

    res.status(200).json({ incomingReqs, acceptedReqs });
  } catch (error) {
    console.log("Error in getFriendRequests controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function outgoingFriendRequest(req, res) {
  try {
    const outgoingRequests = await FriendRequest.findOutgoing(req.user.id);
    res.status(200).json(outgoingRequests);
  } catch (error) {
    console.log("Error in outgoingFriendRequest controller:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
}
