import { Redirect } from "expo-router";
import { Tabs } from "expo-router/tabs";
import { Icon } from "../../components/Icons";
import { useColors } from "../../components/ui";
import { useT } from "../../lib/i18n";
import { useSession } from "../../lib/session";

export default function TabsLayout() {
  const t = useT();
  const c = useColors();
  const session = useSession();
  if (!session.ready) return null;
  if (!session.client) return <Redirect href="/connect" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.border },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("tab.run"), tabBarIcon: ({ color }) => <Icon name="prompt" color={color} /> }} />
      <Tabs.Screen
        name="tasks"
        options={{
          title: t("tab.tasks"),
          href: session.features.tasks ? undefined : null,
          tabBarBadge: session.tasks?.length ? session.tasks.length : undefined,
          tabBarIcon: ({ color }) => <Icon name="tasks" color={color} />,
        }}
      />
      <Tabs.Screen
        name="agents"
        options={{ title: t("tab.agents"), href: session.features.agents ? undefined : null, tabBarIcon: ({ color }) => <Icon name="agents" color={color} /> }}
      />
      <Tabs.Screen
        name="pilot"
        options={{ title: t("tab.pilot"), href: session.features.pilot ? undefined : null, tabBarIcon: ({ color }) => <Icon name="remote" color={color} /> }}
      />
      <Tabs.Screen name="history" options={{ title: t("tab.history"), tabBarIcon: ({ color }) => <Icon name="history" color={color} /> }} />
      <Tabs.Screen name="settings" options={{ title: t("tab.settings"), tabBarIcon: ({ color }) => <Icon name="settings" color={color} /> }} />
    </Tabs>
  );
}
