import * as vscode from 'vscode';
import { RemainderItem } from './RemainderItem';
import { DateTime } from 'luxon';

interface Remainder{
    title: string,
    id: string,
    time:string,
    notified?: boolean,
    description: string,
    done?: boolean,
    snoozeCount?: number,
    repeatDays? : number[]
}
export class ReminderProvider implements vscode.TreeDataProvider<RemainderItem>{
    private _onDidChangeTreeData: vscode.EventEmitter<RemainderItem | undefined | null | void> = new vscode.EventEmitter<RemainderItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<RemainderItem | undefined | null | void> = this._onDidChangeTreeData.event;
    constructor(private remainders: Remainder[]) {}
    refresh(): void{
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element: RemainderItem): vscode.TreeItem {
        return element;
    }
    getChildren(element? :RemainderItem): Thenable<RemainderItem[]>{
        const now = DateTime.now();
        if(!element){
            return Promise.resolve([
                new RemainderItem('ACTIVE', 'group-active','group-active', '','', true),
                new RemainderItem('MISSED', 'group-missed','group-missed', '','', true),
                new RemainderItem('FINISHED', 'group-finished','group-finished', '','', true)
            ]);
        }
        if(element.label === 'ACTIVE'){
            const active = this.remainders.filter(r => DateTime.fromISO(r.time) >= now && !r.done);
            return Promise.resolve(
                active.map(r => {
                    const formattedTime = DateTime.fromISO(r.time).setLocale('pl').toFormat('dd.LL.yyyy HH:mm');
                    return new RemainderItem(`🔔 ${r.title}`,r.id,r.title, r.description || '', formattedTime, false, undefined, r.done || false,'activeRemainder', r.repeatDays);
                })
            );
        }
        if (element.label === 'MISSED'){
            const missed = this.remainders.filter(r => DateTime.fromISO(r.time) < now);
            return Promise.resolve(
                missed.map(r => {
                    const formattedTime = DateTime.fromISO(r.time).setLocale('pl').toFormat('dd.LL.yyyy HH:mm');
                    return new RemainderItem(`⚠️ ${r.title}` ,r.id,r.title, r.description || '', formattedTime, false, undefined, r.done || false, 'missedRemainder', r.repeatDays);
                })
            );
        }
        if(element.label === 'FINISHED'){
            const done = this.remainders.filter(r => r.done === true);
            return Promise.resolve(
                done.map(r => {
                    const formattedTime = DateTime.fromISO(r.time).setLocale('pl').toFormat('dd.LL.yyyy HH:mm');
                    return new RemainderItem( `✅ ${r.title}`,r.id,r.title, r.description || '',formattedTime ,false, undefined, r.done || false, 'finishedRemainder', r.repeatDays);
                })
            );
        }
        return Promise.resolve([]);
    }
}