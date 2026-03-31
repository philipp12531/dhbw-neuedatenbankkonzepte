export interface IMessageStatus {
    userId: string;
    status: 'sent' | 'delivered' | 'read';
    at: Date;
}