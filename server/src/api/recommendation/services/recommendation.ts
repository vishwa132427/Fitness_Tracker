import { GoogleGenAI } from "@google/genai";

type Goal = "lose" | "maintain" | "gain";

type RecommendationPayload = {
    summary: string;
    foodSuggestions: Array<{
        name: string;
        reason: string;
        timing: string;
    }>;
    exerciseSuggestions: Array<{
        name: string;
        duration: number;
        intensity: string;
        reason: string;
    }>;
    source: "ai" | "fallback";
};

type UserProfile = {
    age?: number;
    weight?: number;
    height?: number;
    goal?: Goal;
    dailyCalorieIntake?: number;
    dailyCalorieBurn?: number;
    username?: string;
};

type FoodLog = {
    name: string;
    calories: number;
    mealType: string;
    createdAt?: string;
};

type ActivityLog = {
    name: string;
    duration: number;
    calories: number;
    createdAt?: string;
};

const ai = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
    : null;

const getIsoDate = (daysAgo = 0) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return date.toISOString();
};

const getTodayKey = () => new Date().toISOString().split("T")[0];

const buildFallbackRecommendations = (
    user: UserProfile,
    foodLogs: FoodLog[],
    activityLogs: ActivityLog[]
): RecommendationPayload => {
    const todayKey = getTodayKey();
    const todaysFood = foodLogs.filter((entry) => entry.createdAt?.startsWith(todayKey));
    const todaysActivities = activityLogs.filter((entry) => entry.createdAt?.startsWith(todayKey));
    const caloriesConsumed = todaysFood.reduce((sum, entry) => sum + Number(entry.calories || 0), 0);
    const caloriesBurned = todaysActivities.reduce((sum, entry) => sum + Number(entry.calories || 0), 0);
    const intakeGoal = Number(user.dailyCalorieIntake || 2000);
    const burnGoal = Number(user.dailyCalorieBurn || 400);
    const goal = user.goal || "maintain";
    const calorieGap = intakeGoal - caloriesConsumed;
    const burnGap = Math.max(burnGoal - caloriesBurned, 0);

    const foodPresets: Record<Goal, RecommendationPayload["foodSuggestions"]> = {
        lose: [
            {
                name: "Greek yogurt bowl with berries",
                timing: "Breakfast or snack",
                reason: "High protein and filling while keeping calories controlled."
            },
            {
                name: "Grilled chicken salad with mixed vegetables",
                timing: "Lunch",
                reason: "Lean protein and fiber support fat loss and steady energy."
            },
            {
                name: "Paneer or tofu stir-fry with sauteed vegetables",
                timing: "Dinner",
                reason: "Balanced meal with protein and lower calorie density."
            }
        ],
        maintain: [
            {
                name: "Oats with fruit and nuts",
                timing: "Breakfast",
                reason: "Provides steady energy and a balanced mix of carbs, fats, and fiber."
            },
            {
                name: "Rice, dal, and a side of vegetables",
                timing: "Lunch",
                reason: "Simple balanced meal that is easy to portion consistently."
            },
            {
                name: "Egg or paneer wrap with salad",
                timing: "Dinner",
                reason: "Supports recovery without overshooting calories."
            }
        ],
        gain: [
            {
                name: "Peanut butter banana oats smoothie",
                timing: "Breakfast or post-workout",
                reason: "Calorie-dense and easy to consume when trying to gain muscle."
            },
            {
                name: "Chicken, rice, and curd bowl",
                timing: "Lunch",
                reason: "Good mix of protein and carbs to support training volume."
            },
            {
                name: "Paneer sandwich with fruit",
                timing: "Snack",
                reason: "Adds extra protein and calories without much prep."
            }
        ]
    };

    const exercisePresets: Record<Goal, RecommendationPayload["exerciseSuggestions"]> = {
        lose: [
            {
                name: "Brisk walking",
                duration: 35,
                intensity: "Moderate",
                reason: "Easy to recover from and effective for increasing calorie burn."
            },
            {
                name: "Cycling or jogging intervals",
                duration: 20,
                intensity: "Moderate to high",
                reason: "Helps close the calorie-burn gap efficiently."
            },
            {
                name: "Full-body bodyweight circuit",
                duration: 25,
                intensity: "Moderate",
                reason: "Builds consistency and preserves muscle during fat loss."
            }
        ],
        maintain: [
            {
                name: "Mixed cardio session",
                duration: 25,
                intensity: "Moderate",
                reason: "Supports heart health and keeps activity levels stable."
            },
            {
                name: "Light strength training",
                duration: 30,
                intensity: "Moderate",
                reason: "Maintains strength and muscle without excess fatigue."
            },
            {
                name: "Mobility and stretching",
                duration: 15,
                intensity: "Low",
                reason: "Improves movement quality and supports recovery."
            }
        ],
        gain: [
            {
                name: "Upper and lower body strength split",
                duration: 45,
                intensity: "Moderate to high",
                reason: "Prioritizes progressive overload for muscle gain."
            },
            {
                name: "Compound lift session",
                duration: 40,
                intensity: "High",
                reason: "Focuses effort on the movements that drive the most muscle stimulus."
            },
            {
                name: "Short incline walk",
                duration: 15,
                intensity: "Low",
                reason: "Keeps activity up without interfering much with recovery."
            }
        ]
    };

    const summary = goal === "lose"
        ? `You have ${Math.max(calorieGap, 0)} kcal left in your intake target and ${burnGap} kcal left in your burn goal today, so prioritize lean protein, vegetables, and one moderate workout.`
        : goal === "gain"
            ? `You are tracking toward a muscle-gain plan. Aim to close roughly ${Math.max(calorieGap, 0)} kcal of intake with protein-rich meals and keep training focused on strength work.`
            : `You have ${Math.max(calorieGap, 0)} kcal remaining in your intake target today. Keep meals balanced and add a moderate activity session if you still need ${burnGap} kcal to hit your burn goal.`;

    return {
        summary,
        foodSuggestions: foodPresets[goal],
        exerciseSuggestions: exercisePresets[goal],
        source: "fallback"
    };
};

const buildPrompt = (user: UserProfile, foodLogs: FoodLog[], activityLogs: ActivityLog[]) => {
    const recentFood = foodLogs.slice(0, 8).map((entry) => ({
        name: entry.name,
        calories: entry.calories,
        mealType: entry.mealType,
        createdAt: entry.createdAt
    }));

    const recentActivities = activityLogs.slice(0, 8).map((entry) => ({
        name: entry.name,
        duration: entry.duration,
        calories: entry.calories,
        createdAt: entry.createdAt
    }));

    return [
        "You are generating concise daily fitness recommendations for a fitness tracker app.",
        "Use the user's goal, calorie targets, and recent behavior to produce practical suggestions.",
        "Return only valid JSON matching the schema.",
        "Avoid medical claims and unsafe advice.",
        JSON.stringify({
            user,
            recentFood,
            recentActivities,
            today: getTodayKey()
        })
    ].join("\n");
};

const generateAiRecommendations = async (
    user: UserProfile,
    foodLogs: FoodLog[],
    activityLogs: ActivityLog[]
) => {
    if (!ai) {
        throw new Error("Gemini API key is missing");
    }

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ text: buildPrompt(user, foodLogs, activityLogs) }],
        config: {
            responseMimeType: "application/json",
            responseJsonSchema: {
                type: "object",
                properties: {
                    summary: { type: "string" },
                    foodSuggestions: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                reason: { type: "string" },
                                timing: { type: "string" }
                            },
                            required: ["name", "reason", "timing"]
                        }
                    },
                    exerciseSuggestions: {
                        type: "array",
                        items: {
                            type: "object",
                            properties: {
                                name: { type: "string" },
                                duration: { type: "number" },
                                intensity: { type: "string" },
                                reason: { type: "string" }
                            },
                            required: ["name", "duration", "intensity", "reason"]
                        }
                    }
                },
                required: ["summary", "foodSuggestions", "exerciseSuggestions"]
            }
        }
    });

    const parsed = JSON.parse(response.text) as Omit<RecommendationPayload, "source">;

    return {
        ...parsed,
        source: "ai" as const
    };
};

export const getDailyRecommendations = async (strapi: any, userId: number): Promise<RecommendationPayload> => {
    const user = await strapi.entityService.findOne("plugin::users-permissions.user", userId, {
        fields: ["username", "age", "weight", "height", "goal", "dailyCalorieIntake", "dailyCalorieBurn"]
    }) as UserProfile;

    const foodLogs = await strapi.entityService.findMany("api::food-log.food-log", {
        fields: ["name", "calories", "mealType", "createdAt"],
        filters: {
            users_permissions_user: userId,
            createdAt: {
                $gte: getIsoDate(6)
            }
        },
        sort: { createdAt: "desc" },
        limit: 20
    }) as FoodLog[];

    const activityLogs = await strapi.entityService.findMany("api::activity-log.activity-log", {
        fields: ["name", "duration", "calories", "createdAt"],
        filters: {
            users_permissions_user: userId,
            createdAt: {
                $gte: getIsoDate(6)
            }
        },
        sort: { createdAt: "desc" },
        limit: 20
    }) as ActivityLog[];

    try {
        return await generateAiRecommendations(user, foodLogs, activityLogs);
    } catch (error) {
        strapi.log.warn("Falling back to deterministic recommendations");
        return buildFallbackRecommendations(user, foodLogs, activityLogs);
    }
};
