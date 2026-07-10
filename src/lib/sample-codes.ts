export interface SampleCode {
  id: string;
  day: number;
  title: string;
  description: string;
  category: string;
  code: string;
}

export const SAMPLE_CODES: SampleCode[] = [
  {
    id: "day1-hello",
    day: 1,
    title: "Day 1 - Your First Program",
    description: "The simplest Python program. Python runs each line top to bottom and prints text to the screen.",
    category: "Python Fundamentals",
    code: `# Your very first Python program
print("Hello, World!")
print("I am learning Python.")
print("This is fun!")`,
  },
  {
    id: "day2-variables",
    day: 2,
    title: "Day 2 - Variables and Data Types",
    description: "Variables are labeled boxes that store information. Watch Python create each one and fill it with a value.",
    category: "Python Fundamentals",
    code: `# Variables store information
name = "Alex"
age = 13
height = 1.65
is_student = True

print(name, "is", age, "years old")`,
  },
  {
    id: "day5-if-else",
    day: 5,
    title: "Day 5 - Making Decisions",
    description: "Python checks conditions and chooses a path. Watch which branch Python actually takes.",
    category: "Python Fundamentals",
    code: `# Making decisions with if / elif / else
temperature = 25

if temperature > 30:
    print("It is hot outside!")
elif temperature > 20:
    print("It is a nice day.")
else:
    print("It is cold outside.")`,
  },
  {
    id: "day7-while",
    day: 7,
    title: "Day 7 - While Loop",
    description: "A while loop repeats code as long as a condition stays True. Watch the counter change each time.",
    category: "Python Fundamentals",
    code: `# While loop: repeat while condition is True
count = 1

while count <= 5:
    print("Count is", count)
    count = count + 1

print("Loop finished!")`,
  },
  {
    id: "day8-for",
    day: 8,
    title: "Day 8 - For Loop and range()",
    description: "A for loop repeats a known number of times. range() generates the numbers to loop over.",
    category: "Python Fundamentals",
    code: `# For loop with range()
total = 0

for i in range(1, 6):
    total = total + i
    print("Added", i, "total is now", total)

print("Final total:", total)`,
  },
  {
    id: "day10-functions",
    day: 10,
    title: "Day 10 - Functions",
    description: "Functions are reusable blocks. Watch Python jump into the function, then come back with a result.",
    category: "Python Fundamentals",
    code: `# Functions are reusable blocks of code
def greet(name):
    message = "Hello, " + name + "!"
    return message

greeting = greet("Sam")
print(greeting)

greeting2 = greet("Riya")
print(greeting2)`,
  },
  {
    id: "day12-lists",
    day: 12,
    title: "Day 12 - Lists",
    description: "Lists store many values in order. Watch the list grow as Python appends new items.",
    category: "Python Fundamentals",
    code: `# Lists store many values in order
fruits = ["apple", "banana", "cherry"]
print(fruits)

fruits.append("date")
fruits.append("elderberry")
print(fruits)

print("First fruit:", fruits[0])
print("Total fruits:", len(fruits))`,
  },
  {
    id: "day13-dicts",
    day: 13,
    title: "Day 13 - Dictionaries",
    description: "Dictionaries store key-value pairs. Watch new keys appear as Python adds them.",
    category: "Python Fundamentals",
    code: `# Dictionaries store key-value pairs
student = {"name": "Alex", "age": 13}
print(student)

student["city"] = "Mumbai"
student["grade"] = "A"
print(student)

print(student["name"], "lives in", student["city"])`,
  },
  {
    id: "day15-exceptions",
    day: 15,
    title: "Day 15 - Exception Handling",
    description: "Python can catch errors gracefully with try/except. The program keeps running instead of crashing.",
    category: "Python Fundamentals",
    code: `# Handling errors gracefully
try:
    number = int("hello")
    print(number)
except ValueError:
    print("That is not a valid number!")

print("Program continues normally.")`,
  },
  {
    id: "day22-prompts",
    day: 22,
    title: "Day 22 - Prompt Templates",
    description: "AI prompts are built by combining strings. Watch Python assemble the full prompt piece by piece.",
    category: "AI Theory",
    code: `# Building a prompt for an AI model
system_prompt = "You are a helpful tutor."
user_name = "Riya"
user_question = "What is a variable?"

full_prompt = system_prompt + " "
full_prompt = full_prompt + user_name + " asks: "
full_prompt = full_prompt + user_question

print(full_prompt)`,
  },
  {
    id: "day27-messages",
    day: 27,
    title: "Day 27 - Chat Messages",
    description: "AI chat uses a list of message dictionaries. Each message has a role and content. Watch the list build up.",
    category: "Practical AI",
    code: `# Chat messages structure for AI
messages = []

messages.append({"role": "system", "content": "You are friendly."})
messages.append({"role": "user", "content": "Hi there!"})
messages.append({"role": "assistant", "content": "Hello!"})

print(messages[1]["content"])
print("Total messages:", len(messages))`,
  },
  {
    id: "fibonacci-memo",
    day: 10,
    title: "Recursion - Memoized Fibonacci",
    description: "Classic recursion with caching. Watch the call stack grow and the cache fill up to avoid repeated work.",
    category: "Python Fundamentals",
    code: `# Memoization: caching results to avoid repeated work
fibonacci_cache = {}

def fib(n):
    if n <= 2:
        return 1
    if n in fibonacci_cache:
        return fibonacci_cache[n]
    fibonacci_cache[n] = fib(n - 1) + fib(n - 2)
    return fibonacci_cache[n]

result = fib(6)
print(result)`,
  },
];

export const DEFAULT_CODE = SAMPLE_CODES[0].code;
