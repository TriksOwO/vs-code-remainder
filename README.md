# ⏰ VSCode remainder!

As and developer i can tell that sometimes writing code can get you loose track of time and forget about the world around you.
With this plugin, its no longer an problem! Set remainders directly in VSCode and let your editor remind you of upcoming events.

---

### ✨ Features
- ⏰ **Set reminders** at a specific hour or date
- 🔁 **Repeat** reminders on selected weekdays
- 🔔 **Notification popups** when a reminder is due
- 💤 **Snooze** reminders for a short period of time
- ✅ **Mark as done** – and automatically reschedule repeating reminders
- 📅 **Natural time parsing**: `+1h`, `+30m`, `20:00`, `20:00 18:6:2025`
- 📂 **Tree View Panel** in the sidebar to manage all reminders
- 🔔 **Bell icon** in the status bar displaying remianders in the next 24 hours
- ℹ️ **Remainders marked as done** can be made active again with button next to them
- 📝 **Description** can be added to reminders, it is shown in tooltip on hover

---

## ⚙️ How it works?
When its time for remiander, a notification will pop up in VSCode, giving you option to click **Dissmiss** or **Snooze**.
Dissmissed remainder are markded as done, or moved to next schulded day if it is a repeating reminder.
Snoozed reminders will be rescheduled for a short period of time of 5 minutes. Not clicking remainder also counts as Snooze.
There can be max 3 Snoozes, after it remainder goes to Missed Reminders or is moved for next sheulded day if its a repeating reminder.
Remainders pop ups are **Modal** meaning that they are shown on the middle of screen with Sound alert.

Each remainder has its own **Unique ID** so remainders with same name can be created.

⚠️ Note: this tooltip **ONLY** uses 24 hour format. And only supports **English** language.

---

## 📷 Preview 
![Remainder prezentation](media/prezentacja.png)

---

## 🚀 Getting Started

### 🔧 Usage
1. Simply just open the command Pallete and search for 'Add remainder' option and follow the prompts.
2. If your inputs are correct, remainder will be added to active section, and thats all!

## 📘 Time Format Examples

| Format               | Meaning                         |
|----------------------|---------------------------------|
| `+1h`                | One hour from now               |
| `+30m`               | Thirty minutes from now         |
| `+2h15m`             | Two hours and fifteen minutes   |
| `20:00`              | Today at 8:00 PM (or tomorrow)  |
| `20:00 18:6:2025`    | Specific date and time          |

---

## 🔁 Repeating Reminders

You can choose any days of the week (e.g., **Monday...**) when setting a reminder, it will be shown in Quick pick menu.  
When you mark a repeating reminder as **done**, it auto-moves to the **next scheduled day**.

⚠️ You can only mark a repeating reminder as "done" **on the day it's due**.

---

## 🧠 Data Storage

All reminders are saved locally in your VSCode global state — **no internet connection required**.

---

## 📄 License

MIT © 2025 TriksOwO