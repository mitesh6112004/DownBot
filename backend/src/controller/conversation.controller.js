import { AppError } from "../utils/AppError.js";
import { sendSuccess } from "../utils/apiResponse.js";

export async function handleMessage(req,res){

    const { content, conversation } = req.body; 

    if(!conversation) {
        
    }
}