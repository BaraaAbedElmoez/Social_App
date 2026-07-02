import mongoose, { HydratedDocument, Types } from "mongoose";
import { GenderEnum, providerEnum, RoleEnum } from "../common/Enum/user.enum";
import { Hash } from "../common/utils/security/hash";
import { AppError } from "../common/utils/global-error-handler";
import { generateOtp, sendEmail } from "../common/utils/email/send.email";
import { eventEmitter } from "../common/utils/email/email.events";
import { EventEnum } from "../common/Enum/email.enum";
import { otpTemplate } from "../common/utils/email/email.templete";

export interface IUser {
  firstName: string;
  lastName: string;
  userName: string;
  email: string;
  password: string;
  age: number;
   friends?: Types.ObjectId[];
    profilePic?:string
  phone?: string;
  address?: string ;
  gender?: GenderEnum;
  provider?: providerEnum;
  confirmed:boolean
  deletedAt?:Date;
  role?: RoleEnum;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxLength: 25,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
      minLength: 3,
      maxLength: 25,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    

    password: {
      type: String,
      required: function():boolean{
        return this.provider==providerEnum.system?true:false
      },
      minlength: 6,
    },

    age: {
      type: Number,
      required: function():boolean{
        return this.provider==providerEnum.system?true:false
      },
      min: 18,
      max: 60,
    },

    phone: {
      type: String,
      required:function():boolean{
        return this.provider==providerEnum.system?true:false
      }
    },

    address: {
      type: String,
      trim: true,
      minLength: 3,
      maxLength: 100,
    },
    deletedAt:String,
    gender: {
      type: String,
      enum: Object.values(GenderEnum),
      default: GenderEnum.male,
    },

    role: {
      type: String,
      enum: Object.values(RoleEnum),
      default: RoleEnum.user,
    },
    provider:{
      type:String,
      enum:Object.values(providerEnum),
      default:providerEnum.system
    },

    confirmed: {
      type: Boolean,
      default: false,
    },
      profilePic:String,
      friends:[{type:Types.ObjectId,ref:"User"}]
  },

  {
    timestamps: true,
    strict: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    strictQuery:true
  },

);

userSchema
  .virtual("userName")
  .get(function (this: any) {
    return `${this.firstName} ${this.lastName}`;
  }).set(function (value: string) {

    this.set({firstName:value.split(" ")[0],lastName:value.split(" ")[1]})
  })

  /*userSchema.pre("validate",function(){
  console.log(`---------------pre validate hock-------------`);
  if(this.age<18){
    throw new AppError("age is too small");
  }
})
userSchema.post("validate",function(){
  console.log(`---------------post validate hock-------------`);
})*/


/*userSchema.pre("save",function(this:HydratedDocument<IUser>&{is_new:boolean}){
  console.log(`---------------pre hock1-------------`);
  
  this.is_new=this.isNew
  if(this.isModified("password")){
      this.password=Hash({plain_text:this.password})
  }
})


userSchema.post("save",async function(){
  console.log(`---------------post hock2-------------`);
  const that=this as HydratedDocument<IUser> & {is_new:boolean}
  if(that.is_new){
    const otp=await generateOtp();
    eventEmitter.emit(EventEnum.confirmEmail,async()=>
    {
      await sendEmail({

        to:this.email,
        subject:"hello from social App",
        html:otpTemplate({ otp, expiration: 10 })
      })
    })
  }
})*/


/*userSchema.pre(["updateOne","deleteOne"],{document:true,query:false},function(){
  console.log(`---------------pre updateOne or deleteOne hock-------------`);
  
})*/





const userModel =mongoose.models.User ||mongoose.model<IUser>("User", userSchema);

export default userModel;