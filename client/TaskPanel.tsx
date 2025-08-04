import React, { useEffect, useState } from "react";
import Confetti from "react-confetti";

type Topic = "Linux Basics" | "Folder Structure" | "Disk Space" | "Other Stuff";

interface TaskPanelProps {
  terminalOutput: string; // Single command received from terminal
}

const tasksMap: Record<Topic, string[]> = {
  "Linux Basics": [
    "Run `ls` to list directory contents",
    "Use `pwd` to print working directory",
    "Try `cd ..` to move up one level",
    "Use `man ls` to read manual",
    "Run `echo Hello` to print text",
  ],
  "Folder Structure": [
    "List `/etc`, `/usr`, `/home` directories",
    "Explore `ls -R` for recursive structure",
    "Create folder with `mkdir demo`",
    "Delete with `rmdir demo`",
    "View file tree with `tree` command",
  ],
  "Disk Space": [
    "Use `df -h` to check disk usage",
    "Run `du -sh *` to see folder sizes",
    "Check inode usage with `df -i`",
    "Clean up with `sudo apt clean`",
    "Install `ncdu` and run it",
  ],
  "Other Stuff": [
    "Use `top` to monitor system",
    "Try `kill` to stop a process",
    "Use `history` to see command list",
    "Run `uptime` to check boot time",
    "Check user info with `whoami`",
  ],
};

const matchKeywords: Record<Topic, string[]> = {
  "Linux Basics": ["ls", "pwd", "cd ..", "man ls", "echo Hello"],
  "Folder Structure": ["/etc", "ls -R", "mkdir", "rmdir", "tree"],
  "Disk Space": ["df -h", "du -sh", "df -i", "apt clean", "ncdu"],
  "Other Stuff": ["top", "kill", "history", "uptime", "whoami"],
};

const TaskPanel: React.FC<TaskPanelProps> = ({ terminalOutput }) => {
  const [activeTab, setActiveTab] = useState<Topic>("Linux Basics");
  const [completedTasks, setCompletedTasks] = useState<Record<Topic, Set<number>>>({
    "Linux Basics": new Set(),
    "Folder Structure": new Set(),
    "Disk Space": new Set(),
    "Other Stuff": new Set(),
  });
  const [celebratedTopics, setCelebratedTopics] = useState<Set<Topic>>(new Set());
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (!terminalOutput) return;

    Object.entries(matchKeywords).forEach(([topic, keywords]) => {
      keywords.forEach((keyword, index) => {
        if (terminalOutput.toLowerCase().includes(keyword.toLowerCase())) {
          setCompletedTasks((prev) => {
            const updated = new Set(prev[topic as Topic]);
            if (!updated.has(index)) {
              updated.add(index);
              return { ...prev, [topic as Topic]: updated };
            }
            return prev;
          });
        }
      });
    });
  }, [terminalOutput]);

  useEffect(() => {
    const allDone = completedTasks[activeTab].size === tasksMap[activeTab].length;
    const notCelebrated = !celebratedTopics.has(activeTab);

    if (allDone && notCelebrated && completedTasks[activeTab].size > 0) {
      setCelebratedTopics((prev) => new Set(prev).add(activeTab));
      setShowConfetti(true);

      try {
        const sound = new Audio("https://cdn.pixabay.com/download/audio/2022/10/03/audio_56efaf062e.mp3");
        sound.play().catch(console.error);
      } catch (e) {
        console.log("Sound not available");
      }

      setTimeout(() => setShowConfetti(false), 5000);
    }
  }, [completedTasks, activeTab, celebratedTopics]);

  const tasks = tasksMap[activeTab];
  const progress = `${activeTab} – ${completedTasks[activeTab].size} of ${tasks.length} done`;
  const isTopicComplete = completedTasks[activeTab].size === tasks.length;

  return (
    <div className="p-4 bg-gray-900 text-white h-full overflow-y-auto relative">
      {showConfetti && (
        <Confetti
          width={window.innerWidth / 2}
          height={window.innerHeight}
          recycle={false}
          numberOfPieces={200}
        />
      )}

      <h2 className="text-2xl font-bold mb-4">Teaching: Basic Linux Fundamentals</h2>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {Object.keys(tasksMap).map((topic) => {
          const topicComplete = completedTasks[topic as Topic].size === tasksMap[topic as Topic].length;
          return (
            <span
              key={topic}
              className={`px-3 py-1 cursor-pointer rounded-full text-sm relative ${
                activeTab === topic
                  ? "bg-blue-600 text-white"
                  : topicComplete
                  ? "bg-green-600 text-white"
                  : "bg-gray-700 text-gray-300"
              }`}
              onClick={() => setActiveTab(topic as Topic)}
            >
              {topic}
              {topicComplete && <span className="ml-1">✅</span>}
            </span>
          );
        })}
      </div>

      {/* Progress */}
      <div className={`text-sm mb-2 font-mono ${isTopicComplete ? "text-green-400" : "text-gray-300"}`}>
        {progress}
        {isTopicComplete && " 🎉"}
      </div>

      {/* Task List */}
      <ul className="space-y-2">
        {tasks.map((task, index) => {
          const completed = completedTasks[activeTab].has(index);
          return (
            <li
              key={index}
              className={`p-2 rounded text-sm transition-all duration-300 ${
                completed ? "bg-green-600 text-white" : "bg-gray-800 text-gray-300"
              }`}
            >
              <span className="flex items-center">
                {completed && <span className="mr-2">✅</span>}
                {task}
              </span>
            </li>
          );
        })}
      </ul>

      {/* Debug info (optional) */}
      {process.env.NODE_ENV === "development" && (
        <div className="mt-4 p-2 bg-gray-800 rounded text-xs">
          <div>Last command detected: {terminalOutput}</div>
        </div>
      )}
    </div>
  );
};

export default TaskPanel;
