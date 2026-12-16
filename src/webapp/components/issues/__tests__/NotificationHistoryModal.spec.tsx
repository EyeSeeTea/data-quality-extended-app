import React from "react";
import { vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { NotificationHistoryModal } from "$/webapp/components/issues/NotificationHistoryModal";

vi.mock("@eyeseetea/d2-ui-components", () => ({
    ConfirmationDialog: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

describe("NotificationHistoryModal", () => {
    it("shows the message text returned by DHIS2", () => {
        render(
            <NotificationHistoryModal
                isOpen={true}
                onClose={() => {}}
                issueNotification={{
                    id: "conversation-id",
                    subject: "Issue subject",
                    messages: [
                        {
                            id: "message-id",
                            text: "Please review this issue",
                            sender: { id: "user-id", displayName: "Test User" },
                        },
                    ],
                }}
            />
        );

        expect(screen.getByText("Please review this issue")).toBeInTheDocument();
        expect(screen.getByText("Sent by: Test User")).toBeInTheDocument();
    });
});
