import { GraphQLEnumType, GraphQLID, GraphQLInt, GraphQLObjectType, GraphQLString } from "graphql"



export let GenderType=new GraphQLEnumType({
    name:"genderType",
    values:{
        male:{value:"male"},
        feMale:{value:"feMale"}
    }
})



export let UserType=new GraphQLObjectType({
    name:"getUser",
    fields:{
        _id:{type:GraphQLID},
        firstName:{type:GraphQLString},
        lastName:{type:GraphQLString},
        email:{type:GraphQLString},
        phone:{type:GraphQLString},
        profilePic:{type:GraphQLString},
        age:{type:GraphQLInt},
    }
})
