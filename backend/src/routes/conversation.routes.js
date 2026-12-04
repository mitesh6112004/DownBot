import { Router } from "express"
import { requireAuth } from "../middleware/auth.middleware.js";
import { sendMessageValidator } from "../validators/conversation.validator.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  handleMessage,
  getAllConversations,
  getMessagesByConversation,
} from "../controller/conversation.controller.js";

const router = Router(); 

/**
 * @POST 
 * @route /api/v1/conversation
 * @desc handle the user message
 * req.body should contain the user message and conversation ID (conversationId is optional)
 */
router.post("/", requireAuth, sendMessageValidator, validate, handleMessage);

router.get("/",requireAuth,getAllConversations);

router.get("/messages/:conversationId",requireAuth,getMessagesByConversation);


export default router ; 