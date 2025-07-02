import * as vscode from 'vscode';

export class RemainderItem extends vscode.TreeItem {
    public readonly pureLabel: string;
    public readonly realId: string;
    constructor(
        public readonly label: string,
        realId: string,
        public readonly pureLabelIn: string,
        public readonly description: string = '',
        public readonly time: string,
        public readonly isGroup: boolean = false,
        public readonly tooltip?: string | vscode.MarkdownString,
        public readonly done?: boolean,
        public readonly contextValue?: string,
        public readonly repeatDays: number[] = [],
    ){
       super(label, isGroup ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
       this.realId = realId;
       this.id = this.generateTreeItemId(realId, contextValue);
       this.description = time;
       this.tooltip = this.generateToolTip(description, repeatDays);
       this.contextValue = contextValue;
       this.pureLabel = pureLabelIn;

    }
    private generateTreeItemId(realId: string, contextValue? : string): string {
        const prefix = contextValue ?? 'remainder';
        return `${prefix}-${realId}`;
    }
    private generateToolTip(description: string, repeatDays: number[]): string {
        if(!repeatDays || repeatDays.length === 0) {return description;}
        const daysNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const reapeatText = repeatDays
            .sort((a, b) => a - b)
            .map(i => daysNames[i % 7])
            .join(', ');
        return `${description} - Repeat every ${reapeatText}`;
    }
}