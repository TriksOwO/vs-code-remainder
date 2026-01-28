import * as vscode from 'vscode';
import {DateTime, Duration, Interval} from "luxon";
import { ReminderProvider } from './RemainderProvider';
import { RemainderItem } from './RemainderItem';
import path, { join } from "path";
import {v4 as uuidv4} from 'uuid';

const sound = require("sound-play");
const soundPath = join(__dirname, "..", "media", "ping.wav");
const alarmPath = join(__dirname, "..", "media", "alarm.wav");


interface Remainder {
	title: string;
	id: string;
	time: string;
	description: string;
	notified? : boolean;
	done? : boolean;
	snoozeCount? : number;
	repeatDays?: number[]
}

let repeatDays: number[] = [];
	const days = [
			{label: "Monday", value: 0},
			{label: "Tuesday", value: 1},
			{label: "Wednesday", value: 2},
			{label: "Thursday", value: 3},
			{label: "Friday", value: 4},
			{label: "Saturday", value: 5},
			{label: "Sunday", value: 6},
		];

let remainders: Remainder[] = [];
const snoozeMinutes = 5;
let remainderProvider: ReminderProvider;
let remainderStatusBarItem: vscode.StatusBarItem;
function generateID(){
	const id = uuidv4();
	return id;
}
export function activate(context: vscode.ExtensionContext) {
	remainderStatusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
	remainderStatusBarItem.command = 'remainderView.focus';
	remainderStatusBarItem.tooltip = 'Click to view reminders';
	remainders = loadRemainders(context);
	remainderProvider = new ReminderProvider(remainders);
	vscode.window.registerTreeDataProvider('remainderview', remainderProvider);
	context.subscriptions.push(
		vscode.commands.registerCommand('remainderView.focus', () =>{
			vscode.commands.executeCommand('workbench.view.extension.remainder');
		})
	);
	context.subscriptions.push(
		vscode.commands.registerCommand('vscode-remainder.editRemainder',async (item: RemainderItem) =>{
			const index = remainders.findIndex(r => r.id === item.realId);
			if (index !== -1) {
				const r = remainders[index];
				const choises = [
					{label: "Run date", value: "runDate"},
					{label: "Title", value: "title"},
					{label: "Description", value: "description"},
					{label: "Repeat days", value: "repeatDays"},
				];
				const choice = await vscode.window.showQuickPick(choises, {placeHolder: "Select a field to edit"});
				if(!choice){return;}
				if(choice.value === "runDate"){
					const time  = await vscode.window.showInputBox({prompt: "Please enter the time of the reminder(HH:MM D:M:Y) or relative(e.g. +1h30m) or only hour for the Closest hour (e.g. 15:00)"});
					if(!time){return;}
					const parsed = await parseRemainderTime(time);
					if(!parsed){return;}
					if(parsed < DateTime.now()){
						vscode.window.showErrorMessage("⏳ Reminder time is in the past");
						return;
					}
					r.time = parsed.toISO()!;
				}else if(choice.value === "title"){
					const title = await vscode.window.showInputBox({prompt: "Please enter the title of the reminder"});
					if(!title){return;}
					if(title.length > 30){
						vscode.window.showErrorMessage("❌ Title is too long. Please enter a title with less than 30 characters.");
						return;
					}
					r.title = title;
				}else if(choice.value === "description"){
					const dec = await vscode.window.showInputBox({prompt: "Type in remainder description(optional)"});
					if(!dec){return;}
					r.description = dec;
				}else if (choice.value === "repeatDays"){
					const repeat = await vscode.window.showInputBox({prompt: `Do you want to repeat remainder ${r.title} ? If yes type is yes, otherwise type no or leave blank`});
					if(!repeat){return;}
					if(repeat.toLowerCase() === "yes" || repeat.toLowerCase() === 'y'){
						const selectedDys = await vscode.window.showQuickPick(
							days,
							{
								canPickMany: true,
								placeHolder: "Select days to repeat",
							}
						);
						if(selectedDys && selectedDys.length > 0){
							repeatDays = selectedDys.map(day => day.value);
							r.repeatDays = repeatDays;
							const now = DateTime.now();
							const currTime = DateTime.fromISO(r.time);
							const todayIndex = (now.weekday + 6) % 7;
							const nextReapeat = repeatDays
								.map(day =>{
									const offset = (day + 7 - todayIndex) % 7 || 7;
									return now.plus({days : offset}).set({
										hour: currTime.hour,
										minute: currTime.minute,
										second: 0,
										millisecond: 0
									});
								})
								.sort((a, b) => a.toMillis() - b.toMillis())[0];
							if(nextReapeat){
								r.time = nextReapeat.toISO();
								r.done = false;
								r.notified = false;
							}
						}else{
							r.repeatDays = [];
							r.done = true;
							r.notified = true;
						}
					}
				}
				vscode.window.showInformationMessage(`✅ Updated remainder: ${r.title}`);
				saveRemainders(context);
			}else{
				vscode.window.showErrorMessage(`❌ Could not find remainder ${item.pureLabel}`);
			}
		})
	);
	context.subscriptions.push(
		vscode.commands.registerCommand('vscode-remainder.markAsDone', (item: RemainderItem) =>{
			const index = remainders.findIndex(r => r.id === item.realId);
			if(index !== -1){
				const r = remainders[index];
				if(r.repeatDays && r.repeatDays.length > 0){
					const now = DateTime.now();
					const todayIndex = (now.weekday + 6) % 7;
					const currentTime = DateTime.fromISO(r.time);
					const sameDay = now.hasSame(currentTime, 'day');
					const todayIsScheulded = r.repeatDays.includes(todayIndex);
					if(!sameDay && !todayIsScheulded){
						vscode.window.showInformationMessage("📝 You can't mark this reminder as done because it's not today.");
						return;
					}
					const nextRepaet = r.repeatDays
						.map(day => {
							const offset = (day + 7 - todayIndex) % 7 || 7;
							return now.plus({days : offset}).set({
								hour: currentTime.hour,
								minute: currentTime.minute,
								second: 0,
								millisecond: 0
							});
						})
						.sort((a, b) => a.toMillis() - b.toMillis())[0];
					if(nextRepaet){
						r.time = nextRepaet.toISO();
						r.notified = false;
						r.done = false;
						saveRemainders(context);
						vscode.window.showInformationMessage(`ℹ️ Remainder moved to next schulded day: ${item.pureLabel}`);
					}
				}else{
					remainders[index].done = true;
					remainders[index].notified = true;
					saveRemainders(context);
					vscode.window.showInformationMessage(`✅ Remainder marked as done: ${item.pureLabel}`);
				}
			}else{
				vscode.window.showErrorMessage(`❌ Remainder not found: ${item.pureLabel}`);
			}
		})
	);
	context.subscriptions.push(
		vscode.commands.registerCommand('vscode-remainder.unDone', (item: RemainderItem) =>{
			const index = remainders.findIndex(r => r.id === item.realId);
			if(index !== -1){
				const rem = remainders[index];
				const now = DateTime.now();
				const remainderTime = DateTime.fromISO(rem.time);
				if(remainderTime < now && (!rem.repeatDays || rem.repeatDays.length === 0)){
					vscode.window.showErrorMessage(`⚠️ Can't undone remainder: ${item.pureLabel}. It's time is in past`);
					return;
				}else{
					rem.done = false;
					rem.notified = false;
					vscode.window.showInformationMessage(`✅ Remainder: ${item.pureLabel} is now back as active`);
					saveRemainders(context);
				}
			}else{
				vscode.window.showErrorMessage(`❌ Remainder not found: ${item.pureLabel}`);
			}
		})
	);
	context.subscriptions.push(
		vscode.commands.registerCommand('vscode-remainder.deleteReminder', async (item: RemainderItem) => {
			const remainder = remainders.find(r => r.title === item.pureLabel);
			if(!remainder){
				vscode.window.showErrorMessage(`Remainder: ${item.pureLabel} not found`);
				return;
			}
			if(!remainder.notified){
				playSound("notification",context);
				const selection = await vscode.window.showWarningMessage(`⚠️ Do you really want to delete the reminder: ${item.label} ?`, 'Delete', 'Cancel');
				if(selection !== 'Delete' || !selection){return;}
			} 
			const index = remainders.findIndex(r => r.id === item.realId);
			if (index !== -1){
				remainders.splice(index, 1);
				saveRemainders(context);
				vscode.window.showInformationMessage(`🚫 Remainder deleted: ${item.pureLabel}`);
			}else{
				vscode.window.showErrorMessage(`Remainder: ${item.pureLabel} not found`);
			}
		})
	);
	const addRemainder = vscode.commands.registerCommand('vs-code-remainder.addReminder', async () => {
		const title = await vscode.window.showInputBox({prompt: "Please enter the title of the reminder"});
		if(!title) {return;}
		if(title.length > 30){
			vscode.window.showErrorMessage("❌ Title is too long. Please enter a title with less than 30 characters.");
			return;
		}
		const time = await vscode.window.showInputBox({prompt: "Please enter the time of the reminder(HH:MM D:M:Y) or relative(e.g. +1h30m) or only hour for the Closest hour (e.g. 15:00)"});
		if(!time) {return;}
		const dec = await vscode.window.showInputBox({prompt: "Type in remainder description(optional)"});
		const repeat = await vscode.window.showInputBox({prompt: `Do you want to repeat remainder ${title} ? If yes type is yes, otherwise type no or leave blank`});
		if(!repeat){return;}
		if(repeat?.toLowerCase() === "yes" || repeat?.toLocaleLowerCase() === "y"){
			const selectedDays = await vscode.window.showQuickPick(
				days,
				{
					canPickMany: true,
					placeHolder: "Select days to repeat",
				}
			);
			if(selectedDays && selectedDays.length > 0){
				repeatDays = selectedDays.map(day => day.value);
			}
		}
		const parsed = await parseRemainderTime(time);
		if(!parsed){return;}
		if(parsed < DateTime.now()){
			vscode.window.showErrorMessage("⏳ Reminder time is in the past");
			return;
		}
		const newRemainder: Remainder = {
			title,
			id: generateID(),
			time: parsed.toISO()!,
			description: dec || "",
			notified: false,
			repeatDays: repeatDays,
		};
		remainders.push(newRemainder);
		saveRemainders(context);
		const repeatDaysLabel = repeatDays.length > 0
			? days.filter(d => repeatDays.includes(d.value)).map(d => d.label).join('\n')
			: "";
		const formattedTime = DateTime.fromISO(newRemainder.time).setLocale('pl').toFormat('dd.LL.yyyy HH:mm');
		vscode.window.showInformationMessage(`✅ Reminder added: ${newRemainder.title} at ${formattedTime}` + (repeatDaysLabel ? `\nRepeat on: ${repeatDaysLabel}` : ""));
	});
	context.subscriptions.push(addRemainder);
	context.subscriptions.push(remainderStatusBarItem);
	setInterval(() => {
		checkRemainders(context);
		updateRemainderStatusBar();
	},10 * 100);
}
async function parseRemainderTime(input: string): Promise<DateTime | undefined>{
	const trimmed = input.trim();
	const parsed = trimmed.startsWith('+')
	? (() =>{
		const match = trimmed.match(/^\+((\d+)h)?((\d+)m)?$/);
		if(!match){
			vscode.window.showErrorMessage("❌ Invalid relative time format. Use +1h, +30m or +2h15m.");
			return undefined;
		}
		const hours = match[2] ? parseInt(match[2]) : 0;
		const minutes = match[4] ? parseInt(match[4]) : 0;
		const totalMinutes = hours * 60 + minutes;
		if(totalMinutes > 6000){
			vscode.window.showErrorMessage("❌ Time is too long. Maximum is 100 hours");
			return undefined;
		}
		return DateTime.now().plus({hours, minutes});
	})()
	: (() => {
		if(/^\d{1,2}:\d{2}$/.test(trimmed)){
			const [hours, minutes] = trimmed.split(":");
			const hour = parseInt(hours);
			const minute = parseInt(minutes);
			let dt = DateTime.local().set({hour, minute, second: 0, millisecond: 0});
			if(dt < DateTime.now()){
				dt = dt.plus({days: 1});
			}
			return dt;
		}else{
			const dt = DateTime.fromFormat(trimmed, "HH:mm d:M:y", { zone: 'local' });
			if(!dt.isValid){
				vscode.window.showErrorMessage("❌ Invalid date format. Use HH:mm D:M:Y (e.g. 20:15 18:6:2025)");
				return undefined;
			}
			const now = DateTime.now();
			const maxFuture = now.plus({years: 1});
			if(dt > maxFuture){
				vscode.window.showErrorMessage("❌ Date is too far in the future. Maximum is 1 year");
				return undefined;
			}
			return dt;
		}
	})();
	return parsed;
}
async function checkRemainders(context: vscode.ExtensionContext) {
	const now = DateTime.now();
	for(const r of remainders){
		if(r.notified && DateTime.fromISO(r.time) > now){
			continue;
		}
		const time = DateTime.fromISO(r.time);
		const diff = time.toMillis() - now.toMillis();
		if(!r.notified && diff < -60000){
			vscode.window.showInformationMessage(`📣 Missed reminder: ${r.title}`);
			if(r.repeatDays && r.repeatDays.length > 0){
				const now = DateTime.now();
				const currentTime = DateTime.fromISO(r.time);
				const todayIndex = (now.weekday + 6) % 7;
				const nextRepaet = r.repeatDays
					.map(day => {
						const offset = (day + 7 - todayIndex) % 7 || 7;
						return now.plus({days : offset}).set({
							hour: currentTime.hour,
							minute: currentTime.minute,
							second: 0,
							millisecond: 0
						}); 
					})
					.sort((a, b) => a.toMillis() - b.toMillis())[0];
				if(nextRepaet){
					r.time = nextRepaet.toISO();
					r.notified = false;
					r.done = false;
				}
			}else{
				r.notified = true;
				r.done = false;
			}
			saveRemainders(context);
		}
		else if(!r.notified && diff >= 0 && diff <= 6000 && (r.snoozeCount ?? 0) <= 3){
			r.notified = true;
			playSound("alarm",context);
			showRemainder(r, snoozeMinutes, context);
		}
	}
}
async function showRemainder(r: Remainder, snoozeMinutes : number, context: vscode.ExtensionContext): Promise<void>{
	r.notified = true;
	const timeout = 60 * 250;
	const promptPromise = vscode.window.showInformationMessage(`📌 Remainder: ${r.title}`, "Snooze", "Dismiss");
	const timeoutPromise = new Promise<"AutoSnooze">(resolve => setTimeout(() => resolve("AutoSnooze"), timeout));
	const selection = await Promise.race([promptPromise, timeoutPromise]);
	if(selection === "Snooze" || selection === "AutoSnooze"){
		r.snoozeCount = (r.snoozeCount ?? 0) + 1;
		if(r.snoozeCount <= 3){
			const newTime = DateTime.fromISO(r.time).plus({minutes : snoozeMinutes});
			r.time = newTime.toISO()!;
			r.notified = false;
		}
	}else if(selection === "Dismiss"){ 
		if(!r.repeatDays || r.repeatDays.length === 0){
			r.done = true;
			r.snoozeCount = 0;
		}else{
			const now = DateTime.now();
			const currentTime = DateTime.fromISO(r.time);
			const repeatDays =  r.repeatDays ?? [];
			const todayIndex =  (now.weekday + 6) % 7;
			const nextDayOffset = repeatDays
				.map(day =>{
					const diff = (day + 7 - todayIndex) % 7 || 7;
					return now.plus({days: diff}).set({
						hour: currentTime.hour,
						minute: currentTime.minute,
						second: 0,
						millisecond: 0
					});
					
				})
				.sort((a, b) => a.toMillis() - b.toMillis())[0];
			if(nextDayOffset){
				r.time = nextDayOffset.toISO();
				r.notified = false;
				r.done = false;
				r.snoozeCount = 0;
			}
		}
	}
	saveRemainders(context);
}
function updateRemainderStatusBar(){
	const config = vscode.workspace.getConfiguration('remainder');
	const enableBell = config.get<boolean>("enableBell");
	if(enableBell){
		const now = DateTime.now();
		const upcoming = remainders.filter(r => {
			const time = DateTime.fromISO(r.time);
			return time > now && time.diff(now, 'hours').hours <= 24 && !r.done;
		}).length;
		if(upcoming > 0){
			remainderStatusBarItem.text = `🔔 ${upcoming}`;
			remainderStatusBarItem.show();
		}else{
			remainderStatusBarItem.hide();
		}
	}else{
		remainderStatusBarItem.hide();
	}
}
function loadRemainders(context: vscode.ExtensionContext): Remainder[] {
  const remainders = context.globalState.get<Remainder[]>('remainders', []);
  return remainders;
}
function saveRemainders(context: vscode.ExtensionContext) {
	context.globalState.update('remainders', remainders);
	remainderProvider.refresh();
}
async function playSound(type : "alarm" | "notification",context: vscode.ExtensionContext){
	const config = vscode.workspace.getConfiguration('remainder');
	if(type === "notification" && !config.get<boolean>("enableSound", true)){return;}
	if(type === 'notification'){
		sound.play(soundPath, 1);
	}else{
		sound.play(alarmPath, 1);
	}
}
