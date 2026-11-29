import { Router } from "express"
import { requireAuth } from "../middleware/auth.middleware";
import { sendMessageValidator } from "../validators/conversation.validator";
import { validate } from "../middleware/validate.middleware";

const router = Router(); 

/**
 * @POST 
 * @route /api/v1/conversation
 * @desc handle the user message
 * req.body should contain the user message and conversation ID (conversationId is optional)
 */
router.post("/", requireAuth, sendMessageValidator, validate);


export default router ; 