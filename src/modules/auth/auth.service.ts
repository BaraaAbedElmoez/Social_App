import type { Request, Response, NextFunction } from "express"
import { AppError } from "../../common/utils/global-error-handler"
import userModel, { IUser } from "../../models/user.model"
import { HydratedDocument, Model, Types } from "mongoose"
import BaseRepository from "../../DB/repositories/base.repository"
import UserRepository from "../../DB/repositories/user.repository"
import { Compare, Hash } from "../../common/utils/security/hash"
import { encrypt } from "../../common/utils/security/encrypt"
import { generateOtp, sendEmail } from "../../common/utils/email/send.email"
import { otpTemplate } from "../../common/utils/email/email.templete"
import { eventEmitter } from "../../common/utils/email/email.events"
import { EventEnum } from "../../common/Enum/email.enum"
import { addFCM, block_otp_key, deleteKey, getFcMs, getValue, incr, max_otp_key, otp_key, setValue, ttl } from "../../DB/redis/redis.service"
import { providerEnum, RoleEnum } from "../../common/Enum/user.enum"
import { successResponse } from "../../common/utils/response.success"
import { confirmEmailDto, resendOtpDto, SigninDto, SignupDto } from "./auth.dto"
import { randomUUID } from "node:crypto"
import tokenService from "../../common/service/token.service"
import { CLIENT_ID, REFRESH_ACCESS_KEY_ADMIN, REFRESH_ACCESS_KEY_USER, SECRET_ACCESS_KEY_ADMIN, SECRET_ACCESS_KEY_USER } from "../../config/config.service"
import { OAuth2Client, TokenPayload } from "google-auth-library"
import { S3Service } from "../../common/service/s3.service"
import notificationService from "../../common/service/notification.service"









class UserService {
    private readonly _userModel = new UserRepository(userModel)
    private readonly _tokenService = tokenService
    private readonly _s3service = new S3Service()
    private readonly _notificationService = notificationService


    constructor() { }



    sendEmailOtp = async ({ email, subject }: { email: string, subject: EventEnum }) => {
        const isBlocked = await ttl(block_otp_key(email))
        if (isBlocked && isBlocked > 0) {
            throw new AppError(`you are blocked,please try again after ${isBlocked} seconds`);
        }

        const ttlOtp = await ttl(otp_key({ email, subject }))
        if (ttlOtp && ttlOtp > 0) {
            throw new AppError(`you can resend otp after ${ttlOtp} seconds`);
        }

        const maxOtp = await getValue(max_otp_key(email))
        if (maxOtp >= 3) {
            await setValue({ key: block_otp_key(email), value: "1", ttl: 15 * 60 })
            throw new AppError("you have exceeded the maximum of tries");
        }



        const otp = generateOtp();
        eventEmitter.emit(EventEnum.confirmEmail, async () => {
            await sendEmail({
                to: email,
                subject: "welcome to social app",
                html: otpTemplate({
                    otp,
                    expiration: 2
                })
            })
            await setValue({ key: otp_key({ email, subject }), value: Hash({ plain_text: `${otp}` }), ttl: 60 * 2 })
            await incr(max_otp_key(email))
        })
    }



    signup = async (req: Request, res: Response, next: NextFunction) => {
        let { firstName, lastName, email, password, cPassword, age, gender, address, phone }: SignupDto = req.body

        await this._userModel.checkUser(email)
        const userData: Partial<IUser> = {
            firstName,
            lastName,
            email,
            password: Hash({ plain_text: password }),
            age,
        };

        if (gender) userData.gender = gender;
        if (address) userData.address = address;
        if (phone) userData.phone = encrypt(phone);


        const otp = await generateOtp()

        eventEmitter.emit((EventEnum.confirmEmail), async () => {
            await sendEmail({ to: email, subject: "Email Confirmation", html: otpTemplate({ otp, expiration: 10 }) })
            await setValue({ key: otp_key({ email, subject: EventEnum.confirmEmail }), value: Hash({ plain_text: `${otp}` }), ttl: 60 * 2 })
            await setValue({ key: max_otp_key(email), value: "1", ttl: 30 })
        })



        const user: HydratedDocument<IUser> = await this._userModel.create(userData);
        successResponse({ res, status: 201, message: "user signup successfully", data: user });
    }


    confirmEmail = async (req: Request, res: Response, next: NextFunction) => {
        const { email, code }: confirmEmailDto = req.body;
        const otpExist = await getValue(otp_key({ email }))
        if (!otpExist) {
            throw new AppError("code expired");
        }
        const match = Compare({ plain_text: code, cipher_text: otpExist })
        if (!match) {
            throw new AppError("invalid code");
        }
        const user = await this._userModel.findOneAndUpdate({
            filter: { email, confirmed: false, provider: providerEnum.system },
            update: { confirmed: true }
        })
        if (!user) {
            throw new AppError("user not exist");
        }
        await deleteKey(otp_key({ email }))
        successResponse({ res, status: 201, message: "email confirmed successfully" });
    }


    Signin = async (req: Request, res: Response, next: NextFunction) => {
        const { email, password, fcm }: SigninDto = req.body
        const user = await this._userModel.findOne({
            filter: {
                email: email, provider: providerEnum.system,
                confirmed: { $exists: true }
            }
        })
        if (!user) {
            throw new AppError("user not exist")
        }
        else {
            const match = Compare({ plain_text: password, cipher_text: user.password })
            if (!match) {
                throw new AppError("invalid password")
            }

            const jwtid = randomUUID();
            const access_token = this._tokenService.GenerateToken({
                payload: { id: user._id, email: user.email },
                secret_key: user?.role == RoleEnum.user ? SECRET_ACCESS_KEY_USER! : SECRET_ACCESS_KEY_ADMIN!,
                options: {
                    expiresIn: 60 * 60,
                    jwtid
                }
            })
            const refresh_token = this._tokenService.GenerateToken({
                payload: { id: user._id, email: user.email }, secret_key: user?.role == RoleEnum.user ? REFRESH_ACCESS_KEY_USER! : REFRESH_ACCESS_KEY_ADMIN!, options: {
                    expiresIn: "1y",
                    jwtid
                }
            })


            if (fcm) {
                await addFCM({ userId: user._id, FCMToken: fcm })
                const tokens = await getFcMs(user._id)

                await this._notificationService.sendNotifications({
                    tokens, data: {
                        title: `hi ${user.firstName}`,
                        body: `new login  at${new Date()}`
                    }
                })
            }
            successResponse({ res, status: 201, data: { access_token, refresh_token } })
        }
    }


    getProfile = async (req: Request, res: Response, next: NextFunction) => {
        successResponse({ res, status: 201, message: "user founded", data: { user: req.user } })
    }


    resendOtp = async (req: Request, res: Response, next: NextFunction) => {
        const { email }: resendOtpDto = req.body
        const user = await this._userModel.findOne({
            filter: { email, confirmed: false, provider: providerEnum.system }
        })
        if (!user) {
            throw new AppError("user not exits");
        }

        await this.sendEmailOtp({ email, subject: EventEnum.confirmEmail })

        successResponse({ res, status: 201, message: "otp resend successfully" });
    }



    forgetPassword = async (req: Request, res: Response, next: NextFunction) => {
        const { email } = req.body;

        const user = await this._userModel.findOne({
            filter: {
                email,
                provider: providerEnum.system,
                confirmed: true
            }
        })
        if (!user) {
            throw new AppError("user not exist");
        }
        await this.sendEmailOtp({ email, subject: EventEnum.forgetPassword })
        successResponse({ res, status: 201, message: "password updated" });
    }

    resetPassword = async (req: Request, res: Response, next: NextFunction) => {
        const { email, code, password } = req.body;
        const optValue = await getValue(otp_key({ email, subject: EventEnum.forgetPassword }))
        if (!optValue) {
            throw new AppError("otp expired");
        }
        if (!Compare({ plain_text: code, cipher_text: optValue })) {
            throw new AppError("invalid otp");
        }
        const user = await this._userModel.findOneAndUpdate({
            filter: {
                email, provider: providerEnum.system,
                confirmed: true
            },
            update: {
                password: await Hash({ plain_text: password }),
                changeCredential: new Date()
            }
        })
        if (!user) {
            throw new AppError("user not exist");
        }
        await deleteKey(otp_key({ email, subject: EventEnum.forgetPassword }))
        successResponse({ res, status: 201, message: "password updated" });

    }

    SignupGmail = async (req: Request, res: Response, next: NextFunction) => {
        const { idToken } = req.body
        const client = new OAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken,
            audience: CLIENT_ID!
        })
        const payload = ticket.getPayload();
        const { email, email_verified, name, picture } = payload as TokenPayload

        if (!email) {
            throw new AppError("Email is required", 400);
        }
        let user = await this._userModel.findOne({
            filter: { email }
        })
        if (!user) {
            user = await this._userModel.create({
                email,
                confirmed: email_verified!,
                userName: name!,
                //profilePicture:picture!,
                provider: providerEnum.google
            })
        }
        if (user.provider == providerEnum.system) {
            throw new Error("please login on system only");
        }


        const access_token = this._tokenService.GenerateToken({
            payload: { id: user._id, email: user.email },
            secret_key: user?.role == RoleEnum.user ? SECRET_ACCESS_KEY_USER! : SECRET_ACCESS_KEY_ADMIN!,
            options: {
                expiresIn: "1day"
            }
        })
        successResponse({ res, status: 201, message: "success signin with gmail", data: { access_token } })
    }

    uploadImage = async (req: Request, res: Response, next: NextFunction) => {
        /* const urls=await this._s3service.uploadFiles({
             files:req.files as Express.Multer.File[],
             path:"users/many"
         })*/


        const { ContentType, fileName } = req.body;
        const { urls, key } = await this._s3service.createPerSignedUrl({
            ContentType,
            fileName,
            path: `users/${req?.user?._id}`
        })
        await this._userModel.findOneAndUpdate({
            filter: { _id: req?.user?._id },
            update: { profilePic: key }
        })
        successResponse({ res, data: { urls, key } })
    }


    //------------graphql-----------


    getUsers = async () => {
        return await this._userModel.find({ filter: {} })
    }
    getUser = async (userId: Types.ObjectId) => {
        return await this._userModel.findOne({ filter: { _id: userId } })
    }

}


export default new UserService();