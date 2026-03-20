// User
export type User = {
    id: string;
    email: string;
    username: string;
    token: string;
    documentId?: string;
    age?: number;
    weight?: number;
    height?: number;
    goal?: "lose" | "maintain" | "gain";
    dailyCalorieIntake?: number;
    dailyCalorieBurn?: number;
    createdAt?: string;
} | null;

// Credentials
export type Credentials = {
    username?: string;
    email: string;
    password: string;
};

// User Form Data
export interface UserData {
    name: string;
    age: number;
    weight: number;
    height: number | null;
    goal: "lose" | "maintain" | "gain";
    dailyCalorieIntake?: number;
    dailyCalorieBurn?: number;
    createdAt: string;
}

// Profile Form Data
export interface ProfileFormData {
    age: number;
    weight: number;
    height: number;
    goal: string;
    dailyCalorieIntake: number;
    dailyCalorieBurn: number;
}

// Food
export interface FormData {
    name: string;
    calories: number;
    mealType: string;
}

// Food Entry
export interface FoodEntry {
    id: number | string;
    name: string;
    calories: number;
    mealType: "breakfast" | "lunch" | "dinner" | "snack";
    date: string;
    createdAt?: string;
    documentId?: string;
}

// Activity Entry
export interface ActivityEntry {
    id: number;
    name: string;
    duration: number;
    calories: number;
    date: string;
    documentId: string;
    createdAt?: string;
}

export interface WeightEntry {
    id: number | string;
    weight: number;
    note?: string;
    documentId?: string;
    createdAt?: string;
}

export interface RecommendationItem {
    name: string;
    reason: string;
    timing?: string;
    duration?: number;
    intensity?: string;
}

export interface DailyRecommendations {
    summary: string;
    foodSuggestions: RecommendationItem[];
    exerciseSuggestions: RecommendationItem[];
    source: "ai" | "fallback";
}

export type AppContextType = {
    user: User;
    setUser: React.Dispatch<React.SetStateAction<User>>;
    login: (credentials: Credentials) => Promise<void>;
    signup: (credentials: Credentials) => Promise<void>;
    fetchUser: (token: string) => Promise<void>;
    isUserFetched: boolean;
    logout: () => void;
    onboardingCompleted: boolean;
    setOnboardingCompleted: React.Dispatch<React.SetStateAction<boolean>>;
    allFoodLogs: FoodEntry[];
    setAllFoodLogs: React.Dispatch<React.SetStateAction<FoodEntry[]>>;
    allActivityLogs: ActivityEntry[];
    setAllActivityLogs: React.Dispatch<React.SetStateAction<ActivityEntry[]>>;
    allWeightLogs: WeightEntry[];
    setAllWeightLogs: React.Dispatch<React.SetStateAction<WeightEntry[]>>;
};

export const initialState: AppContextType = {
    user: null,
    setUser: () => {},
    login: async () => {},
    signup: async () => {},
    fetchUser: async () => {},
    isUserFetched: false,
    logout: () => {},
    onboardingCompleted: false,
    setOnboardingCompleted: () => {},
    allFoodLogs: [],
    setAllFoodLogs: () => {},
    allActivityLogs: [],
    setAllActivityLogs: () => {},
    allWeightLogs: [],
    setAllWeightLogs: () => {},
};
