"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) {k2 = k;}
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) {k2 = k;}
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) {if (Object.prototype.hasOwnProperty.call(o, k)) {ar[ar.length] = k;}}
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) {return mod;}
        var result = {};
        if (mod != null) {for (var k = ownKeys(mod), i = 0; i < k.length; i++) {if (k[i] !== "default") {__createBinding(result, mod, k[i]);}}}
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
const vscode = __importStar(require("vscode"));
let remainders = [];
function activate(context) {
    loadRemainders(context);
    const addRemainder = vscode.commands.registerCommand('vs-code-remainder.addReminder', async () => {
        const title = await vscode.window.showInputBox({ prompt: "Please enter the title of the reminder" });
        if (!title) {
            return;
        }
        const time = await vscode.window.showInputBox({ prompt: "Please enter the time of the reminder" });
        if (!time) {
            return;
        }
        const date = new Date(time);
        if (isNaN(date.getTime())) {
            vscode.window.showErrorMessage("Invalid date");
            return;
        }
        const newRemainder = { title, time: date.toISOString() };
        remainders.push(newRemainder);
        saveRemainders(context);
        vscode.window.showInformationMessage("✅ Reminder added: ${title}");
    });
    context.subscriptions.push(addRemainder);
    setInterval(() => {
        checkRemainders(context);
    }, 10 * 1000);
}
function checkRemainders(context) {
    const now = new Date();
    const dueRemainders = remainders.filter(r => {
        const time = new Date(r.time);
        const diff = time.getTime() - now.getTime();
        return diff >= 0 && diff <= 60000;
    });
    for (const r of dueRemainders) {
        vscode.window.showInformationMessage(`🔔 Reminder: ${r.title}`);
    }
    remainders = remainders.filter(r => {
        const time = new Date(r.time);
        return time > now;
    });
    saveRemainders(context);
}
function loadRemainders(context) {
    remainders = context.globalState.get('remainders') || [];
}
function saveRemainders(context) {
    context.globalState.update('remainders', remainders);
}
//# sourceMappingURL=extension.js.map