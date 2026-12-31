import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Txt } from '@/components/Txt';
import { rpc } from '@/lib/api';
import { useData } from '@/lib/data';
import { ago } from '@/lib/format';
import { confirm } from '@/parts/Confirm';
import { Empty, Header, Screen, Section, Status, TextAction } from '@/parts/Screen';
import { attempt } from '@/parts/Toast';

type Report = {
  id: string;
  subject: string | null;
  subject_name: string | null;
  trip_id: string | null;
  message_id: string | null;
  reason: string;
  detail: string;
  created_at: string;
};

export function ModerationScreen() {
  const queue = useData<Report[]>('open-reports', () => rpc('open_reports'), { volatile: true });
  const { refresh } = queue;
  const [ready, setReady] = useState(false);
  useFocusEffect(useCallback(() => {
    let current = true;
    setReady(false);
    refresh().then(() => { if (current) setReady(true); });
    return () => { current = false; };
  }, [refresh]));

  const review = (report: Report) => confirm({
    title: 'Mark this report as reviewed?',
    body: 'The report leaves the open queue. The review is recorded and the account stays active.',
    yes: 'Mark reviewed',
    run: () => attempt(async () => {
      await rpc('review_report', { report: report.id });
      await refresh();
    }, 'Review recorded.'),
  });

  return (
    <Screen header={<Header back title="Moderation" right={<TextAction label="Refresh" onPress={refresh} />} />}>
      {ready && queue.error ? <Status of={{ ...queue, data: undefined }} />
        : ready && queue.data ? (
          <Section title="Open reports">
            {!queue.data.length && <Empty title="Queue clear" body="New reports from RoamR members appear here." />}
            {queue.data.map((report) => (
              <Section key={report.id} title={report.reason} action={<TextAction label="Mark reviewed" onPress={() => review(report)} />}>
                <Txt v="small" c="sub">{report.subject_name ?? 'Account unavailable'} · {ago(report.created_at)}</Txt>
                {!!report.detail && <Txt>{report.detail}</Txt>}
                <Txt v="caption" c="sub" selectable>{['Report ' + report.id, report.subject && 'Account ' + report.subject, report.trip_id && 'Trip ' + report.trip_id, report.message_id && 'Message ' + report.message_id].filter(Boolean).join('\n')}</Txt>
              </Section>
            ))}
          </Section>
        ) : <Status of={{ ...queue, data: undefined, loading: true }} />}
    </Screen>
  );
}
