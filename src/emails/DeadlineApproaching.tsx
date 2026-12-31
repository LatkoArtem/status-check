import { Card, Frame, Line, Paragraph } from "./Frame";
import { formatDeadline } from "./format-deadline";

interface DeadlineApproachingEmailProps {
  recipientName: string;
  commitmentTitle: string;
  deadline: Date;
  authorName: string;
}

export function DeadlineApproachingEmail({
  recipientName,
  commitmentTitle,
  deadline,
  authorName,
}: DeadlineApproachingEmailProps) {
  return (
    <Frame preview={`Дедлайн менш ніж за 24 години: ${commitmentTitle}`} recipientName={recipientName}>
      <Paragraph>
        Нагадуємо: до дедлайну зобов’язання залишилось менше <strong>24 годин</strong>.
      </Paragraph>
      <Card title={commitmentTitle} edge="#e2483d">
        <Line>Дедлайн: {formatDeadline(deadline)}</Line>
        <Line>Автор: {authorName}</Line>
      </Card>
      <Paragraph>Будь ласка, перевірте статус виконання та оновіть його в системі.</Paragraph>
    </Frame>
  );
}

export default DeadlineApproachingEmail;
