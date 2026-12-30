import { Text } from "@react-email/components";
import { type CommitmentStatus } from "~/server/db/schema";
import { Card, Frame, Paragraph } from "./Frame";

/** The label, its edge, its background and its text: the light theme of globals.css. */
const STATUSES: Record<CommitmentStatus, [string, string, string, string]> = {
  to_check: ["Очікує перевірки", "#1d7afc", "#e0ecff", "#0055cc"],
  expired: ["Прострочено", "#e2483d", "#ffe2df", "#ae2e24"],
  done: ["Виконано", "#22a06b", "#cdf6e2", "#216e4e"],
  not_actual: ["Не актуально", "#8590a2", "#e9ebee", "#44546f"],
  ideas_backlog: ["Ідея", "#8270db", "#ebe6ff", "#5e4db2"],
};

interface StatusChangedEmailProps {
  recipientName: string;
  commitmentTitle: string;
  newStatus: CommitmentStatus;
  changedByName: string;
}

export function StatusChangedEmail({
  recipientName,
  commitmentTitle,
  newStatus,
  changedByName,
}: StatusChangedEmailProps) {
  const [label, edge, backgroundColor, color] = STATUSES[newStatus];
  return (
    <Frame preview={`Статус змінено: ${commitmentTitle}`} recipientName={recipientName}>
      <Paragraph>
        Статус зобов’язання було змінено користувачем <strong>{changedByName}</strong>:
      </Paragraph>
      <Card title={commitmentTitle} edge={edge}>
        <Text
          style={{
            display: "inline-block",
            margin: "0",
            padding: "0 6px",
            borderRadius: "3px",
            backgroundColor,
            color,
            fontSize: "13px",
            fontWeight: "600",
            lineHeight: "20px",
          }}
        >
          {label}
        </Text>
      </Card>
      <Paragraph>Увійдіть до системи, щоб переглянути деталі.</Paragraph>
    </Frame>
  );
}

export default StatusChangedEmail;
