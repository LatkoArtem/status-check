import { Card, Frame, Line, Paragraph } from "./Frame";
import { formatDeadline } from "./format-deadline";

interface AssignedEmailProps {
  recipientName: string;
  commitmentTitle: string;
  deadline: Date;
  role: "executor" | "checker";
}

const ROLE_LABELS = { executor: "виконавцем", checker: "перевіряючим" };

export function AssignedEmail({
  recipientName,
  commitmentTitle,
  deadline,
  role,
}: AssignedEmailProps) {
  return (
    <Frame preview={`Вас призначено ${ROLE_LABELS[role]}: ${commitmentTitle}`} recipientName={recipientName}>
      <Paragraph>
        Вас призначено <strong>{ROLE_LABELS[role]}</strong> у зобов’язанні:
      </Paragraph>
      <Card title={commitmentTitle}>
        <Line>Дедлайн: {formatDeadline(deadline)}</Line>
      </Card>
      <Paragraph>Увійдіть до системи, щоб переглянути деталі.</Paragraph>
    </Frame>
  );
}

export default AssignedEmail;
