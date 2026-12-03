import {z} from "zod"
import {createDocument} from "zod-openapi"
import { credentials, registration } from "./auth.validation"
import {todo, updateTodo} from "./todo.validation"
import { access } from "fs"

const authResponse = z.object({
    accessToken: z.string().min(1)
}).meta({id:'AuthResponse'})

const errorResponse = z.object({
    accessToken: z.string().min(1)
}).meta({id:'ErrorResponse'})

const toDoResponse = z.object({
    id: z.uuid(),
    title: z.string(),
    description: z.string().nullable(),
    completed: z.boolean(),
    userId: z.uuid(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime()
}).meta({id:'Todo'})

const error = (description: string) => {
    json(errorResponse, description)
}

const json = (schema: z.ZodType, description: string) => {
    return {
        description,
        content: {
            'application/json': {schema}
        }
    }
}

const body = (schema: z.ZodType) => {
    return {
        required: true,
        content: {
            'application/json': {schema}
        }
    }
}

const idParam = z.object({
    id: z.uuid().meta({description: "Todo ID"})
})

const secured = [{bearerAuth: []}]

const unauthorized = error('Missing, invalid, or expired access token')

const notFound = error('Todo not found')

export const openAPIDocument = createDocument({
    openapi: '3.1.0',
    info: {
        title: 'Todo List API',
        version: '0.1.0',
        description: 'A simple API for managing your todos'
    },
    tags: [
        {
            name: 'Auth'
        },
        {
            name: 'Todos'
        }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        }
    },
    paths: {
        '/auth/register': {
            post: {
                tags: ['Auth'],
                summary: 'Register a new account',
                requestBody: body(registration),
                responses: {
                    201: json(authResponse, "You have succesfully registered!"),
                    400: error("Invalid registration data"),
                    409: error("Email already in use")
                }
            }
        },
        '/auth/login': {
            post: {
                tags: ['Auth'],
                summary: 'Login to existing account',
                requestBody: body(credentials),
                responses: {
                    201: json(authResponse, "You have succesfully logged in!"),
                    400: error("Invalid login data"),
                    409: error("Invalid email or password")
                }
            }
        },
        '/todos': {
            get: {
                tags: ['Todos'],
                summary: 'Fetch all todos from db',
                responses: {
                    201: json(z.array(toDoResponse), "Fetch all todos from db!"),
                    401: unauthorized,
                },
                security: secured
            },
            post: {
                tags: ['Todos'],
                summary: 'Add a new todos to db!',
                requestBody: body(todo),
                responses: {
                    201: json(toDoResponse, "New todo added successfully!"),
                    400: error('Invalid todo data'),
                    401: unauthorized,
                },
                security: secured
            }
        },
        '/todos/{id}': {
            get:{
                tags: ['Todos'],
                summary: 'Fetch a single todo from db!',
                requestParams: {path: idParam},
                responses: {
                    201: json(toDoResponse, "Fetched the requested todo from db!"),
                    400: error('Invalid ID type! Must be an UUID!'),
                    401: unauthorized,
                    404: notFound
                },
                security: secured
            },
            patch:{
                tags: ['Todos'],
                summary: 'Update a single todo from db!',
                requestParams: {path: idParam},
                requestBody: body(updateTodo),
                responses: {
                    201: json(toDoResponse, "Todo Updated!"),
                    400: error('Invalid ID type! Must be an UUID!'),
                    401: unauthorized,
                    404: notFound
                },
                security: secured
            },
            delete:{
                tags: ['Todos'],
                summary: 'Deleted a single todo from db!',
                requestParams: {path: idParam},
                responses: {
                    201: {description: 'Todo deleted!'},
                    400: error('Invalid ID type! Must be an UUID!'),
                    401: unauthorized,
                    404: notFound
                },
                security: secured
            },
        }
    }
})