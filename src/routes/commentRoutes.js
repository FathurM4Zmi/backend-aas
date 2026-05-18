const express = require("express");
const router = express.Router({ mergeParams: true }); // mergeParams agar bisa akses :reportId dari parent
const {
  getCommentsByReport,
  createComment,
  updateComment,
  deleteComment,
} = require("../controllers/commentController");
const { verifyToken } = require("../middleware/auth");

router.use(verifyToken);

router.get("/", getCommentsByReport);
router.post("/", createComment);
router.put("/:commentId", updateComment);
router.delete("/:commentId", deleteComment);

module.exports = router;
