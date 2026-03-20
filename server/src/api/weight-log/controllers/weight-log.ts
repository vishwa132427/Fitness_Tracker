import { factories } from '@strapi/strapi';

export default factories.createCoreController('api::weight-log.weight-log', ({strapi})=>({
    async create(ctx) {
        const user = ctx.state.user;

        if(!user) return ctx.unauthorized('Login required');

        const body = ctx.request.body.data;
        body.users_permissions_user = user.id;

        const entry = await strapi.entityService.create("api::weight-log.weight-log", {
            data: body,
            populate: ["users_permissions_user"]
        });

        return entry;
    },
    async find(ctx) {
        const user = ctx.state.user;

        if(!user) return ctx.unauthorized('Login required');

        const result = await strapi.entityService.findMany("api::weight-log.weight-log", {
            filters: { users_permissions_user: user.id },
            populate: ["users_permissions_user"],
            sort: { createdAt: "desc" }
        });

        return result;
    },
    async findOne(ctx) {
        const user = ctx.state.user;
        const { id } = ctx.params;

        if(!user) return ctx.unauthorized('Login required');

        const result = await strapi.entityService.findMany("api::weight-log.weight-log", {
            filters: { id, users_permissions_user: user.id },
            populate: ["users_permissions_user"]
        });

        if(!result.length) return ctx.notFound("Not found or not yours");

        return result[0];
    }
}));
