import { Bell } from "lucide-react";

export default function NotificationCard() {
  return (
    <button
      type="button"
      disabled
      aria-label="Notifications are currently unavailable"
      title="Notifications are currently unavailable"
      className="
        flex
        h-9
        w-9
        shrink-0
        items-center
        justify-center
        rounded-full
        cursor-not-allowed
        sm:h-10
        sm:w-10
      "
    >
      <Bell
        size={18}
        strokeWidth={2}
        color="#1E3A5F"
      />
    </button>
  );
}