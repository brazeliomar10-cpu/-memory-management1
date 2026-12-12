let allocator = null;
let currentModule = null;

const $ = (id) => document.getElementById(id);
const message = (text, type = "") => {
  $("message").textContent = text;
  $("message").className = "message" + (type ? " " + type : "");
};

function getBlocks() {
  const vector = allocator.getBlocks();
  const result = [];
  for (let i = 0; i < vector.size(); i++) result.push(vector.get(i));
  return result;
}

function render() {
  const blocks = getBlocks();
  const total = allocator.getTotalSize();
  const used = blocks.filter(b => !b.free).reduce((sum, b) => sum + b.size, 0);
  const free = total - used;

  $("totalStat").textContent = `${total} KB`;
  $("usedStat").textContent = `${used} KB`;
  $("freeStat").textContent = `${free} KB`;
  $("usageStat").textContent = `${Math.round((used / total) * 100)}%`;
  $("endScale").textContent = `${total} KB`;

  const visual = $("memoryBlocks");
  visual.innerHTML = "";
  blocks.forEach(block => {
    const segment = document.createElement("div");
    segment.className = "memory-segment " + (block.free ? "free-segment" : "used-segment");
    segment.style.flex = `${block.size} 1 0`;
    segment.title = `${block.free ? "Free" : block.process}: ${block.size} KB (starts at ${block.start} KB)`;
    const name = document.createElement("strong");
    name.textContent = block.free ? "FREE" : block.process;
    const size = document.createElement("span");
    size.textContent = `${block.size} KB`;
    segment.append(name, size);
    visual.appendChild(segment);
  });

  const tbody = $("processTable");
  tbody.innerHTML = "";
  const allocated = blocks.filter(b => !b.free);
  if (!allocated.length) {
    const row = tbody.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 4;
    cell.className = "empty";
    cell.textContent = "No processes allocated yet.";
    return;
  }
  allocated.forEach(block => {
    const row = tbody.insertRow();
    row.insertCell().textContent = block.process;
    row.insertCell().textContent = `${block.start} KB`;
    row.insertCell().textContent = `${block.size} KB`;
    const actionCell = row.insertCell();
    const button = document.createElement("button");
    button.className = "delete-btn";
    button.textContent = "Deallocate";
    button.addEventListener("click", () => {
      if (allocator.deallocate(block.process)) {
        message(`${block.process} was removed and its memory was released.`, "success");
        render();
      }
    });
    actionCell.appendChild(button);
  });
}

function resetMemory() {
  const size = Number($("memorySize").value);
  if (!Number.isInteger(size) || size < 1 || size > 1000000) {
    message("Enter a whole memory size between 1 and 1,000,000 KB.", "error");
    return;
  }
  allocator.reset(size);
  render();
  message(`Memory has been reset to ${size} KB.`, "success");
}

function allocateProcess() {
  const name = $("processName").value.trim();
  const size = Number($("processSize").value);
  if (!name) return message("Enter a process name first.", "error");
  if (!Number.isInteger(size) || size < 1) return message("Enter a valid process size in KB.", "error");

  const algorithm = $("algorithm").value;
  const success = allocator.allocate(name, size, algorithm);
  if (!success) {
    message(`Allocation failed: no suitable free block for ${name}, or the process name already exists.`, "error");
  } else {
    message(`${name} (${size} KB) allocated using ${algorithm}.`, "success");
    $("processName").value = "";
    $("processSize").value = "";
  }
  render();
}

async function startApp() {
  try {
    currentModule = await createMemoryModule();
    allocator = new currentModule.MemoryAllocator(Number($("memorySize").value));
    $("allocateBtn").addEventListener("click", allocateProcess);
    $("resetBtn").addEventListener("click", resetMemory);
    $("memorySize").addEventListener("keydown", e => { if (e.key === "Enter") resetMemory(); });
    $("processSize").addEventListener("keydown", e => { if (e.key === "Enter") allocateProcess(); });
    render();
    message("C++ engine loaded. Ready to simulate memory allocation.", "success");
  } catch (error) {
    message("Could not load the C++ engine. Build memory.js first, then refresh this page.", "error");
    console.error(error);
  }
}

startApp();
