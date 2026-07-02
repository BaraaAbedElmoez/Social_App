import {  GraphQLInt, GraphQLList, GraphQLNonNull, GraphQLString } from "graphql"
import { AppError } from "../../../common/utils/global-error-handler"
import { GenderType, UserType } from "./user.type"
import { createUserArgs, getUserArgs } from "./user.args"
import authService from "../auth.service"
import { ar } from "zod/locales"
import { authentication_gql } from "../../../common/middleware/authentication"
import { authorization } from "../../../common/middleware/authorization"
import { validation_gql } from "../../../common/middleware/validation"
import { getUserSchema } from "../auth.validation"








export class UserFields{
    constructor(){}

    query=()=>
    {
        return {
            /*getUser:{
                type:UserType,
                args:getUserArgs,
                resolve:(parent:any,args:any)=>{
                   return authService.getUser(args)
                }
            },*/
            listUsers:{
                type:new GraphQLList(UserType),
                resolve:async(parent:any,args:any,context:any)=>
                {
                    console.log({context});

                    
                    return authService.getUsers()
                }

            },
            getUser: {
            type: UserType,
            args: {
                token: {
                    type: new GraphQLNonNull(GraphQLString)
                }
            },
            resolve: async (parent: any, args: any, context: any) => {
                await validation_gql(getUserSchema, args);
                const { user, decoded } = await authentication_gql(args.token);
                await authorization(["user"], user?.role!);
                return authService.getUser(user._id);
            }
            }
                }
    }
    

    mutation=()=>
    {
        return{}
    }

}

export default new UserFields();