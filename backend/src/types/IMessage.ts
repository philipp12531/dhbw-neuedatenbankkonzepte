import {MessageKind} from "./MessageKind";
import {IMessageContent} from "./IMessageContent";
import {IMessageStatus} from "./IMessageStatus";

export interface IMessage {
    _id: string;
    conversationId: string;
    senderId: string;
    kind: MessageKind;
    content: IMessageContent;
    replyToMessageId?: string;
    editedAt?: Date;
    statusByUser: IMessageStatus[];
    createdAt: Date;
}