export type ReminderKey = "breakfast" | "lunch" | "dinner" | "exercise";

export type ReminderConfig = {
    enabled: boolean;
    time: string;
};

export type ReminderSettings = Record<ReminderKey, ReminderConfig>;

export const REMINDER_STORAGE_KEY = "fittrack-reminders";
export const REMINDER_EVENT_NAME = "fittrack-reminders-updated";

export const defaultReminderSettings: ReminderSettings = {
    breakfast: { enabled: true, time: "08:00" },
    lunch: { enabled: true, time: "13:00" },
    dinner: { enabled: true, time: "20:00" },
    exercise: { enabled: true, time: "18:00" },
};

export const reminderMeta: Record<ReminderKey, { label: string; message: string }> = {
    breakfast: {
        label: "Breakfast reminder",
        message: "Time to log your breakfast and stay on track with your nutrition."
    },
    lunch: {
        label: "Lunch reminder",
        message: "Time to have and log your lunch."
    },
    dinner: {
        label: "Dinner reminder",
        message: "Dinner reminder: eat mindfully and log your meal."
    },
    exercise: {
        label: "Exercise reminder",
        message: "Time for your workout. Stay consistent and log your activity after you finish."
    }
};

const isTimeString = (value: unknown): value is string => {
    return typeof value === "string" && /^\d{2}:\d{2}$/.test(value);
};

export const loadReminderSettings = (): ReminderSettings => {
    try {
        const raw = localStorage.getItem(REMINDER_STORAGE_KEY);
        if (!raw) return defaultReminderSettings;

        const parsed = JSON.parse(raw) as Partial<ReminderSettings>;

        return {
            breakfast: {
                enabled: Boolean(parsed.breakfast?.enabled),
                time: isTimeString(parsed.breakfast?.time) ? parsed.breakfast.time : defaultReminderSettings.breakfast.time
            },
            lunch: {
                enabled: Boolean(parsed.lunch?.enabled),
                time: isTimeString(parsed.lunch?.time) ? parsed.lunch.time : defaultReminderSettings.lunch.time
            },
            dinner: {
                enabled: Boolean(parsed.dinner?.enabled),
                time: isTimeString(parsed.dinner?.time) ? parsed.dinner.time : defaultReminderSettings.dinner.time
            },
            exercise: {
                enabled: Boolean(parsed.exercise?.enabled),
                time: isTimeString(parsed.exercise?.time) ? parsed.exercise.time : defaultReminderSettings.exercise.time
            }
        };
    } catch {
        return defaultReminderSettings;
    }
};

export const saveReminderSettings = (settings: ReminderSettings) => {
    localStorage.setItem(REMINDER_STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event(REMINDER_EVENT_NAME));
};
