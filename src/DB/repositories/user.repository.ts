import { Model } from "mongoose";
import BaseRepository from "./base.repository";
import userModel, { IUser } from "../../models/user.model";
import { AppError } from "../../common/utils/global-error-handler";


class UserRepository extends BaseRepository<IUser>{
    constructor(protected readonly model:Model<IUser>=userModel){
        super(model)
    }
    async checkUser(email:string){
        const emailExists=await this.model.findOne({email})
        if(emailExists)
            {
                throw new AppError("email already exist",409)
            }
            return true
    }
}

export default UserRepository;

