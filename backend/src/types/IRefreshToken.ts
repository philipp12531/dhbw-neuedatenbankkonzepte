export interface IRefreshToken {
    _id: string;
    userId: string;
    token: string;
    expiresAt: Date;
    createdAt: Date;
}