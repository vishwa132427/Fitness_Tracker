import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
    type ReminderKey,
    type ReminderSettings,
    REMINDER_EVENT_NAME,
    loadReminderSettings,
    reminderMeta,
} from "../utils/reminders";

const SENT_STORAGE_KEY = "fittrack-reminder-sent-log";

const getTodayKey = () => new Date().toISOString().split("T")[0];

const getCurrentTimeKey = () => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
};

const loadSentLog = (): Partial<Record<ReminderKey, string>> => {
    try {
        const raw = localStorage.getItem(SENT_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
};

const saveSentLog = (log: Partial<Record<ReminderKey, string>>) => {
    localStorage.setItem(SENT_STORAGE_KEY, JSON.stringify(log));
};

const sendReminder = (key: ReminderKey) => {
    const meta = reminderMeta[key];

    if ("Notification" in window && Notification.permission === "granted") {
        new Notification("FitTrack Reminder", {
            body: meta.message,
        });
    }

    toast(meta.message, {
        duration: 6000,
    });
};

const ReminderManager = () => {
    const [settings, setSettings] = useState<ReminderSettings>(() => loadReminderSettings());
    const lastCheckedMinute = useRef("");

    useEffect(() => {
        const handleSettingsUpdate = () => {
            setSettings(loadReminderSettings());
        };

        window.addEventListener(REMINDER_EVENT_NAME, handleSettingsUpdate);
        window.addEventListener("storage", handleSettingsUpdate);

        return () => {
            window.removeEventListener(REMINDER_EVENT_NAME, handleSettingsUpdate);
            window.removeEventListener("storage", handleSettingsUpdate);
        };
    }, []);

    useEffect(() => {
        const checkReminders = () => {
            const currentMinute = getCurrentTimeKey();
            if (lastCheckedMinute.current === currentMinute) return;
            lastCheckedMinute.current = currentMinute;

            const sentLog = loadSentLog();
            const today = getTodayKey();

            (Object.keys(settings) as ReminderKey[]).forEach((key) => {
                const reminder = settings[key];

                if (!reminder.enabled || reminder.time !== currentMinute) return;
                if (sentLog[key] === today) return;

                sendReminder(key);
                sentLog[key] = today;
            });

            saveSentLog(sentLog);
        };

        checkReminders();
        const intervalId = window.setInterval(checkReminders, 30000);

        return () => window.clearInterval(intervalId);
    }, [settings]);

    return null;
};

export default ReminderManager;
