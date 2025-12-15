// client/src/components/Dashboard/GroupList.js
import { styles } from "./styles";

export default function GroupList({ groups, openChat }) {
  return (
    <>
      <div style={styles.sectionTitle}>Groups</div>

      {groups.map((g) => (
        <div
          key={g._id}
          onClick={() => openChat(g._id, g.name, false)}
          style={styles.chatRow}
        >
          <div style={styles.chatRowLeft}>
            <div style={styles.avatar}>{g.name[0]}</div>
            <div>{g.name}</div>
          </div>
        </div>
      ))}
    </>
  );
}
