import { Context } from "koa";
import { getDailyRecommendations } from "../services/recommendation";

export default {
    async daily(ctx: Context) {
        const user = ctx.state.user as { id: number } | undefined;

        if (!user) {
            return ctx.unauthorized("Login required");
        }

        try {
            const recommendations = await getDailyRecommendations(strapi, user.id);
            return ctx.send({ success: true, recommendations });
        } catch (error: any) {
            strapi.log.error("Failed to generate recommendations", error);
            return ctx.internalServerError("Unable to generate recommendations");
        }
    }
}
