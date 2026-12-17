type Message = {
    id: string;
    text: string;
    sender: {
        id: string;
        displayName: string;
    };
};

export type IssueNotification = {
    id: string;
    subject: string;
    messages: Message[];
};
