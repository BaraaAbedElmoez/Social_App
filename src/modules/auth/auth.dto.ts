import * as z from "zod";
import { confirmEmailSchema, resendOtpSchema, signInSchema, signUpSchema } from "./auth.validation";



export type SignupDto=z.infer<typeof signUpSchema.body>
export type confirmEmailDto=z.infer<typeof confirmEmailSchema.body>
export type SigninDto=z.infer<typeof signInSchema.body>
export type resendOtpDto=z.infer<typeof resendOtpSchema.body>