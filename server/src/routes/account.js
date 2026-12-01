import { Router } from "express";
import { adminClient } from "../adminClient.js";

const router = Router();

// DELETE /api/account
// Body: { confirm: "DELETE" }
// Permanently deletes the signed-in user's account and all of their data.
router.delete("/", async (req, res) => {
  if (req.body?.confirm !== "DELETE") {
    return res.status(400).json({ error: "Type DELETE to confirm." });
  }

  let admin;
  try {
    admin = adminClient();
  } catch (err) {
    console.error(err.message);
    return res.status(500).json({ error: "Account deletion isn't set up on the server." });
  }

  const userId = req.user.id; // from the verified token, never from the request body

  // The profile table has no delete rule for users, so it is cleared here first.
  // Weight, nutrition and workout rows are removed automatically when the user is deleted.
  const { error: profileError } = await admin.from("profiles").delete().eq("id", userId);
  if (profileError) {
    console.error("profile delete failed:", profileError);
    return res.status(500).json({ error: "Couldn't delete your account. Try again." });
  }

  const { error: userError } = await admin.auth.admin.deleteUser(userId);
  if (userError) {
    console.error("user delete failed:", userError);
    return res.status(500).json({ error: "Couldn't delete your account. Try again." });
  }

  res.json({ deleted: true });
});

export default router;