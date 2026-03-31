import {IMessageStatus} from "../../types/IMessageStatus";
import {IMessage} from "../../types/IMessage";
import {IMessageContent} from "../../types/IMessageContent";
import {MessageKind} from "../../types/MessageKind";

export class GetMessageDto {
    _id: string;
    conversationId: string;
    senderId: string;
    kind: MessageKind;
    content: IMessageContent;
    replyToMessageId?: string;
    editedAt?: Date;
    statusByUser: IMessageStatus[];
    createdAt: Date;

    constructor(message: IMessage) {
        this._id = message._id;
        this.conversationId = message.conversationId;
        this.senderId = message.senderId;
        this.kind = message.kind;
        this.content = message.content;
        this.replyToMessageId = message.replyToMessageId;
        this.editedAt = message.editedAt;
        this.statusByUser = message.statusByUser;
        this.createdAt = message.createdAt;
    }
}