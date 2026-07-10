export interface SampleCode {
  id: string;
  title: string;
  difficulty: "Easy" | "Medium" | "Hard";
  category: string;
  description: string;
  code: string;
}

export const CATEGORIES = [
  "All",
  "Basics",
  "Control Flow",
  "Functions",
  "Strings",
  "Lists",
  "Dictionaries",
  "OOP",
  "Algorithms",
  "Interview",
  "Recursion",
];

export const DIFFICULTIES = ["All", "Easy", "Medium", "Hard"];

export const SAMPLE_CODES: SampleCode[] = [
  // ─── Basics ──────────────────────────────────────────────
  {
    id: "hello-world",
    title: "Hello World",
    difficulty: "Easy",
    category: "Basics",
    description: "The simplest Python program. Print text to the screen.",
    code: `# Your first Python program
print("Hello, World!")
print("I am learning Python.")`,
  },
  {
    id: "variables-types",
    title: "Variables and Data Types",
    difficulty: "Easy",
    category: "Basics",
    description: "Create variables of different types: string, int, float, bool.",
    code: `# Variables store information
name = "Alex"
age = 13
height = 1.65
is_student = True

print(name, "is", age, "years old")`,
  },
  {
    id: "type-conversion",
    title: "Type Conversion",
    difficulty: "Easy",
    category: "Basics",
    description: "Convert between int, float, and str types.",
    code: `# Convert between types
num_str = "42"
num_int = int(num_str)
num_float = float(num_int)

print(num_str, "->", num_int, "->", num_float)
print("Back to str:", str(num_float))`,
  },
  {
    id: "f-strings",
    title: "f-string Formatting",
    difficulty: "Easy",
    category: "Basics",
    description: "Use f-strings to embed variables inside text.",
    code: `# f-strings make formatting easy
name = "Riya"
score = 95
max_score = 100

message = f"{name} scored {score} out of {max_score}"
print(message)
print(f"Percentage: {score / max_score * 100}%")`,
  },
  {
    id: "swap-variables",
    title: "Swap Variables",
    difficulty: "Easy",
    category: "Basics",
    description: "Swap two variables without a temporary variable using tuple unpacking.",
    code: `# Python swap trick
a = 5
b = 10
print("Before:", a, b)

a, b = b, a
print("After:", a, b)`,
  },
  {
    id: "user-input",
    title: "User Input",
    difficulty: "Easy",
    category: "Basics",
    description: "Use input() to get data from the user. Type your input values in the Program Input box below the code, one per line.",
    code: `# input() reads what the user types
# Enter values in the Program Input box, one per line
name = input("What is your name? ")
age = int(input("How old are you? "))

print("Hello, " + name + "!")
print("Next year you will be " + str(age + 1))`,
  },
  {
    id: "guessing-game",
    title: "Number Guessing Game",
    difficulty: "Medium",
    category: "Control Flow",
    description: "A while loop with input(). Enter your guesses in the Program Input box (try: 3, 5, 7).",
    code: `# Guess the secret number
secret = 7
print("I am thinking of a number between 1 and 10.")

while True:
    guess = int(input("Your guess: "))
    if guess == secret:
        print("Correct! You win!")
        break
    elif guess < secret:
        print("Too low, try again.")
    else:
        print("Too high, try again.")

print("Game over.")`,
  },

  // ─── Control Flow ────────────────────────────────────────
  {
    id: "if-elif-else",
    title: "If / Elif / Else",
    difficulty: "Easy",
    category: "Control Flow",
    description: "Make decisions with conditional statements.",
    code: `# Grade classifier
score = 85

if score >= 90:
    grade = "A"
elif score >= 80:
    grade = "B"
elif score >= 70:
    grade = "C"
else:
    grade = "F"

print(f"Score {score} = Grade {grade}")`,
  },
  {
    id: "while-countdown",
    title: "While Loop Countdown",
    difficulty: "Easy",
    category: "Control Flow",
    description: "Repeat code while a condition is True.",
    code: `# Countdown with while loop
count = 5

while count > 0:
    print(f"Count: {count}")
    count = count - 1

print("Blast off!")`,
  },
  {
    id: "for-range",
    title: "For Loop with range()",
    difficulty: "Easy",
    category: "Control Flow",
    description: "Loop a known number of times using range().",
    code: `# Sum numbers 1 to 5
total = 0

for i in range(1, 6):
    total = total + i
    print(f"Added {i}, total = {total}")

print(f"Final sum: {total}")`,
  },
  {
    id: "nested-loops",
    title: "Nested Loops - Star Pattern",
    difficulty: "Medium",
    category: "Control Flow",
    description: "Use loops inside loops to print a triangle pattern.",
    code: `# Print a right triangle
n = 4

for row in range(1, n + 1):
    line = ""
    for col in range(row):
        line = line + "*"
    print(line)`,
  },
  {
    id: "break-continue",
    title: "Break and Continue",
    difficulty: "Medium",
    category: "Control Flow",
    description: "Use break to exit a loop and continue to skip an iteration.",
    code: `# Find first even number, skip odds
numbers = [1, 3, 5, 8, 9, 10]

for n in numbers:
    if n % 2 == 0:
        print(f"Found even: {n}")
        break
    print(f"Skipping {n}")`,
  },
  {
    id: "while-else",
    title: "While with Else",
    difficulty: "Medium",
    category: "Control Flow",
    description: "The else block runs when the loop condition becomes False (not on break).",
    code: `# Search for a value
target = 7
nums = [1, 3, 5, 7, 9]
i = 0

while i < len(nums):
    if nums[i] == target:
        print(f"Found at index {i}")
        break
    i = i + 1
else:
    print("Not found")`,
  },

  // ─── Functions ───────────────────────────────────────────
  {
    id: "simple-function",
    title: "Simple Function",
    difficulty: "Easy",
    category: "Functions",
    description: "Define and call a function that returns a value.",
    code: `# Define and call a function
def greet(name):
    message = "Hello, " + name + "!"
    return message

result = greet("Sam")
print(result)`,
  },
  {
    id: "default-args",
    title: "Default Arguments",
    difficulty: "Easy",
    category: "Functions",
    description: "Functions can have default parameter values.",
    code: `# Default parameter values
def power(base, exponent=2):
    return base ** exponent

print(power(5))
print(power(5, 3))
print(power(2, 10))`,
  },
  {
    id: "multiple-returns",
    title: "Multiple Return Values",
    difficulty: "Medium",
    category: "Functions",
    description: "Return multiple values as a tuple and unpack them.",
    code: `# Return multiple values
def min_max(numbers):
    return min(numbers), max(numbers)

data = [4, 2, 8, 1, 9]
smallest, largest = min_max(data)
print(f"Min: {smallest}, Max: {largest}")`,
  },
  {
    id: "lambda",
    title: "Lambda Functions",
    difficulty: "Medium",
    category: "Functions",
    description: "Anonymous functions for short operations.",
    code: `# Lambda: one-line functions
square = lambda x: x * x
add = lambda a, b: a + b

print(square(5))
print(add(3, 7))

nums = [1, 2, 3, 4]
doubled = list(map(lambda n: n * 2, nums))
print(doubled)`,
  },
  {
    id: "factorial-recursion",
    title: "Factorial (Recursion)",
    difficulty: "Medium",
    category: "Recursion",
    description: "Classic recursion: n! = n * (n-1)!",
    code: `# Recursive factorial
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

result = factorial(5)
print(f"5! = {result}")`,
  },
  {
    id: "fibonacci-recursion",
    title: "Fibonacci (Naive Recursion)",
    difficulty: "Medium",
    category: "Recursion",
    description: "Naive recursive Fibonacci. Notice the repeated calls.",
    code: `# Naive recursive Fibonacci
def fib(n):
    if n <= 2:
        return 1
    return fib(n - 1) + fib(n - 2)

print(fib(6))`,
  },
  {
    id: "fibonacci-memo",
    title: "Fibonacci (Memoized)",
    difficulty: "Hard",
    category: "Recursion",
    description: "Optimized Fibonacci with caching. Watch the cache prevent redundant calls.",
    code: `# Memoized Fibonacci
cache = {}

def fib(n):
    if n <= 2:
        return 1
    if n in cache:
        return cache[n]
    cache[n] = fib(n - 1) + fib(n - 2)
    return cache[n]

print(fib(6))`,
  },

  // ─── Strings ─────────────────────────────────────────────
  {
    id: "string-methods",
    title: "String Methods",
    difficulty: "Easy",
    category: "Strings",
    description: "Common string operations: upper, lower, strip, replace.",
    code: `# String methods
text = "  Hello World  "

clean = text.strip()
upper = clean.upper()
lower = clean.lower()
replaced = clean.replace("World", "Python")

print(f"Clean: '{clean}'")
print(f"Upper: '{upper}'")
print(f"Replaced: '{replaced}'")`,
  },
  {
    id: "string-slicing",
    title: "String Slicing",
    difficulty: "Easy",
    category: "Strings",
    description: "Extract parts of a string using [start:stop:step].",
    code: `# String slicing
text = "Python"

print(text[0])
print(text[0:3])
print(text[-3:])
print(text[::-1])
print(text[1:5:2])`,
  },
  {
    id: "palindrome",
    title: "Palindrome Check",
    difficulty: "Easy",
    category: "Strings",
    description: "Check if a string reads the same forwards and backwards.",
    code: `# Palindrome check
def is_palindrome(word):
    return word == word[::-1]

print(is_palindrome("radar"))
print(is_palindrome("hello"))
print(is_palindrome("level"))`,
  },
  {
    id: "count-vowels",
    title: "Count Vowels",
    difficulty: "Easy",
    category: "Strings",
    description: "Count vowel characters in a string.",
    code: `# Count vowels
def count_vowels(text):
    count = 0
    for char in text:
        if char in "aeiouAEIOU":
            count = count + 1
    return count

print(count_vowels("Hello World"))
print(count_vowels("Python"))`,
  },
  {
    id: "anagram-check",
    title: "Anagram Check",
    difficulty: "Medium",
    category: "Strings",
    description: "Check if two strings contain the same letters in different order.",
    code: `# Anagram: same letters, different order
def is_anagram(a, b):
    return sorted(a) == sorted(b)

print(is_anagram("listen", "silent"))
print(is_anagram("hello", "world"))`,
  },

  // ─── Lists ───────────────────────────────────────────────
  {
    id: "list-basics",
    title: "List Basics",
    difficulty: "Easy",
    category: "Lists",
    description: "Create, access, and modify lists.",
    code: `# List operations
fruits = ["apple", "banana", "cherry"]

fruits.append("date")
fruits.insert(0, "avocado")

print(fruits)
print(f"First: {fruits[0]}")
print(f"Count: {len(fruits)}")

fruits.remove("banana")
print(fruits)`,
  },
  {
    id: "list-comprehension",
    title: "List Comprehension",
    difficulty: "Medium",
    category: "Lists",
    description: "Create lists concisely with comprehension syntax.",
    code: `# List comprehensions
squares = [x * x for x in range(1, 6)]
print(squares)

evens = [x for x in range(10) if x % 2 == 0]
print(evens)

words = ["hi", "hello", "hey"]
lengths = [len(w) for w in words]
print(lengths)`,
  },
  {
    id: "find-max",
    title: "Find Maximum",
    difficulty: "Easy",
    category: "Lists",
    description: "Find the largest number in a list without using max().",
    code: `# Find max manually
def find_max(numbers):
    largest = numbers[0]
    for n in numbers:
        if n > largest:
            largest = n
    return largest

data = [3, 7, 2, 9, 4, 8]
print(f"Max: {find_max(data)}")`,
  },
  {
    id: "remove-duplicates",
    title: "Remove Duplicates",
    difficulty: "Easy",
    category: "Lists",
    description: "Remove duplicate values from a list while preserving order.",
    code: `# Remove duplicates
def deduplicate(items):
    seen = []
    for item in items:
        if item not in seen:
            seen.append(item)
    return seen

data = [1, 3, 2, 3, 4, 1, 5, 2]
print(deduplicate(data))`,
  },
  {
    id: "two-sum",
    title: "Two Sum",
    difficulty: "Medium",
    category: "Interview",
    description: "Find two numbers that add up to target. Classic hash map approach.",
    code: `# Two Sum with hash map
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []

print(two_sum([2, 7, 11, 15], 9))`,
  },
  {
    id: "binary-search",
    title: "Binary Search",
    difficulty: "Medium",
    category: "Algorithms",
    description: "Find an item in a sorted list. O(log n) time.",
    code: `# Binary search
def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

data = [1, 3, 5, 7, 9, 11]
print(binary_search(data, 7))`,
  },

  // ─── Dictionaries ────────────────────────────────────────
  {
    id: "dict-basics",
    title: "Dictionary Basics",
    difficulty: "Easy",
    category: "Dictionaries",
    description: "Store and retrieve key-value pairs.",
    code: `# Dictionary operations
student = {"name": "Alex", "age": 13}

student["city"] = "Mumbai"
student["age"] = 14

print(student["name"])
print(student.get("grade", "No grade"))

del student["city"]
print(student)`,
  },
  {
    id: "word-frequency",
    title: "Word Frequency Counter",
    difficulty: "Medium",
    category: "Dictionaries",
    description: "Count how many times each word appears in text.",
    code: `# Count word frequencies
def word_count(text):
    counts = {}
    for word in text.split():
        if word in counts:
            counts[word] = counts[word] + 1
        else:
            counts[word] = 1
    return counts

result = word_count("the cat sat on the mat the cat")
print(result)`,
  },
  {
    id: "dict-comprehension",
    title: "Dictionary Comprehension",
    difficulty: "Medium",
    category: "Dictionaries",
    description: "Build dictionaries concisely.",
    code: `# Dict comprehension
squares = {x: x * x for x in range(1, 6)}
print(squares)

words = ["apple", "pie", "banana"]
lengths = {w: len(w) for w in words}
print(lengths)`,
  },
  {
    id: "group-by",
    title: "Group By Category",
    difficulty: "Medium",
    category: "Dictionaries",
    description: "Group items into buckets using a dictionary.",
    code: `# Group items by category
items = [("apple", "fruit"), ("carrot", "veg"), ("banana", "fruit")]

groups = {}
for name, category in items:
    if category not in groups:
        groups[category] = []
    groups[category].append(name)

print(groups)`,
  },

  // ─── OOP ─────────────────────────────────────────────────
  {
    id: "simple-class",
    title: "Simple Class",
    difficulty: "Medium",
    category: "OOP",
    description: "Define a class with an __init__ method and instance variables.",
    code: `# A simple Dog class
class Dog:
    def __init__(self, name):
        self.name = name

    def bark(self):
        return self.name + " says Woof!"

rex = Dog("Rex")
print(rex.bark())`,
  },
  {
    id: "bank-account",
    title: "Bank Account Class",
    difficulty: "Hard",
    category: "OOP",
    description: "A class with deposit and withdraw methods that track balance.",
    code: `# Bank account with methods
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance = self.balance + amount

    def withdraw(self, amount):
        if amount <= self.balance:
            self.balance = self.balance - amount

acc = Account("Alex", 100)
acc.deposit(50)
acc.withdraw(30)
print(acc.owner + ": $" + str(acc.balance))`,
  },
  {
    id: "inheritance",
    title: "Inheritance",
    difficulty: "Hard",
    category: "OOP",
    description: "A child class extends a parent class with new behavior.",
    code: `# Inheritance example
class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

class Cat(Animal):
    def speak(self):
        return self.name + " says Meow!"

kitty = Cat("Whiskers")
print(kitty.speak())`,
  },

  // ─── Algorithms ──────────────────────────────────────────
  {
    id: "bubble-sort",
    title: "Bubble Sort",
    difficulty: "Medium",
    category: "Algorithms",
    description: "Sort a list by swapping adjacent out-of-order pairs.",
    code: `# Bubble sort
def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
    return arr

data = [5, 2, 9, 1, 7, 3]
print(bubble_sort(data))`,
  },
  {
    id: "linear-search",
    title: "Linear Search",
    difficulty: "Easy",
    category: "Algorithms",
    description: "Search for a value by checking each element in order.",
    code: `# Linear search
def linear_search(arr, target):
    for i in range(len(arr)):
        if arr[i] == target:
            return i
    return -1

data = [10, 23, 45, 70, 11]
print(linear_search(data, 45))`,
  },
  {
    id: "prime-check",
    title: "Prime Number Check",
    difficulty: "Easy",
    category: "Algorithms",
    description: "Check if a number is prime (only divisible by 1 and itself).",
    code: `# Check if a number is prime
def is_prime(n):
    if n < 2:
        return False
    for i in range(2, n):
        if n % i == 0:
            return False
    return True

print(is_prime(7))
print(is_prime(10))`,
  },
  {
    id: "gcd",
    title: "GCD (Euclidean Algorithm)",
    difficulty: "Medium",
    category: "Algorithms",
    description: "Find the greatest common divisor using the Euclidean algorithm.",
    code: `# Greatest common divisor
def gcd(a, b):
    while b != 0:
        a, b = b, a % b
    return a

print(gcd(48, 18))
print(gcd(100, 75))`,
  },
  {
    id: "collatz",
    title: "Collatz Conjecture",
    difficulty: "Medium",
    category: "Algorithms",
    description: "The 3n+1 problem. Every number apparently reaches 1.",
    code: `# Collatz sequence
def collatz(n):
    steps = 0
    while n != 1:
        if n % 2 == 0:
            n = n // 2
        else:
            n = 3 * n + 1
        steps = steps + 1
    return steps

print(f"Steps: {collatz(7)}")`,
  },
  {
    id: "reverse-number",
    title: "Reverse a Number",
    difficulty: "Easy",
    category: "Interview",
    description: "Reverse the digits of an integer mathematically.",
    code: `# Reverse digits of a number
def reverse_number(n):
    result = 0
    while n > 0:
        digit = n % 10
        result = result * 10 + digit
        n = n // 10
    return result

print(reverse_number(1234))`,
  },
  {
    id: "fizzbuzz",
    title: "FizzBuzz",
    difficulty: "Easy",
    category: "Interview",
    description: "The classic interview problem. Print Fizz, Buzz, or FizzBuzz.",
    code: `# FizzBuzz
for i in range(1, 16):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`,
  },
  {
    id: "valid-parens",
    title: "Valid Parentheses",
    difficulty: "Hard",
    category: "Interview",
    description: "Check if brackets are balanced using a stack.",
    code: `# Valid parentheses with stack
def is_valid(s):
    stack = []
    pairs = {")": "(", "]": "[", "}": "{"}
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack[-1] != pairs[ch]:
                return False
            stack.pop()
    return len(stack) == 0

print(is_valid("()[]{}"))
print(is_valid("([)]"))`,
  },
  {
    id: "missing-number",
    title: "Missing Number",
    difficulty: "Medium",
    category: "Interview",
    description: "Find the missing number in a sequence from 0 to n.",
    code: `# Find missing number
def missing(nums, n):
    expected = n * (n + 1) // 2
    actual = sum(nums)
    return expected - actual

print(missing([3, 0, 1], 3))`,
  },
  {
    id: "roman-to-int",
    title: "Roman to Integer",
    difficulty: "Medium",
    category: "Interview",
    description: "Convert Roman numerals to integers.",
    code: `# Roman numeral to integer
def roman_to_int(s):
    values = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}
    total = 0
    for i in range(len(s)):
        if i + 1 < len(s) and values[s[i]] < values[s[i + 1]]:
            total = total - values[s[i]]
        else:
            total = total + values[s[i]]
    return total

print(roman_to_int("XIV"))`,
  },
  {
    id: "sum-of-digits",
    title: "Sum of Digits",
    difficulty: "Easy",
    category: "Algorithms",
    description: "Add all digits of a number together.",
    code: `# Sum of digits
def digit_sum(n):
    total = 0
    while n > 0:
        total = total + n % 10
        n = n // 10
    return total

print(digit_sum(12345))`,
  },
  {
    id: "count-down-up",
    title: "Count Down and Up",
    difficulty: "Easy",
    category: "Control Flow",
    description: "Print numbers descending then ascending using a loop.",
    code: `# Count down then up
n = 3
result = []

for i in range(n, 0, -1):
    result.append(i)

for i in range(1, n + 1):
    result.append(i)

print(result)`,
  },
  {
    id: "even-filter",
    title: "Filter Even Numbers",
    difficulty: "Easy",
    category: "Lists",
    description: "Extract only even numbers from a list.",
    code: `# Filter evens
def get_evens(nums):
    result = []
    for n in nums:
        if n % 2 == 0:
            result.append(n)
    return result

print(get_evens([1, 2, 3, 4, 5, 6, 7, 8]))`,
  },
  {
    id: "accumulate",
    title: "Running Total",
    difficulty: "Easy",
    category: "Lists",
    description: "Build a list of cumulative sums.",
    code: `# Running total
def running_total(nums):
    result = []
    total = 0
    for n in nums:
        total = total + n
        result.append(total)
    return result

print(running_total([1, 2, 3, 4, 5]))`,
  },
  {
    id: "exception-handling",
    title: "Exception Handling",
    difficulty: "Medium",
    category: "Basics",
    description: "Use try/except to handle errors gracefully.",
    code: `# Handle errors gracefully
try:
    number = int("hello")
    print(number)
except ValueError:
    print("Not a valid number!")

print("Program continues")`,
  },
  {
    id: "ai-prompt-template",
    title: "AI Prompt Template",
    difficulty: "Medium",
    category: "Strings",
    description: "Build an AI prompt by combining strings.",
    code: `# Build a prompt for an AI
system = "You are a helpful tutor."
user = "Riya"
question = "What is a variable?"

prompt = system + " " + user + " asks: " + question
print(prompt)`,
  },
  {
    id: "chat-messages",
    title: "AI Chat Messages",
    difficulty: "Medium",
    category: "Dictionaries",
    description: "Build a list of message dicts for AI chat.",
    code: `# Chat messages structure
messages = []

messages.append({"role": "system", "content": "Be friendly."})
messages.append({"role": "user", "content": "Hi!"})
messages.append({"role": "assistant", "content": "Hello!"})

print(messages[1]["content"])
print(f"Total: {len(messages)} messages")`,
  },
  {
    id: "string-reverse-words",
    title: "Reverse Words in Sentence",
    difficulty: "Medium",
    category: "Strings",
    description: "Reverse the order of words in a sentence.",
    code: `# Reverse word order
def reverse_words(sentence):
    words = sentence.split()
    return " ".join(words[::-1])

print(reverse_words("Hello World Python"))`,
  },
  {
    id: "max-of-three",
    title: "Max of Three Numbers",
    difficulty: "Easy",
    category: "Control Flow",
    description: "Find the largest of three numbers using conditionals.",
    code: `# Find max of three
def max_of_three(a, b, c):
    if a >= b and a >= c:
        return a
    elif b >= a and b >= c:
        return b
    else:
        return c

print(max_of_three(10, 25, 15))`,
  },
  {
    id: "leap-year",
    title: "Leap Year Check",
    difficulty: "Easy",
    category: "Control Flow",
    description: "Determine if a year is a leap year.",
    code: `# Leap year checker
def is_leap(year):
    if year % 400 == 0:
        return True
    if year % 100 == 0:
        return False
    if year % 4 == 0:
        return True
    return False

print(is_leap(2024))
print(is_leap(1900))
print(is_leap(2000))`,
  },
  {
    id: "grade-calculator",
    title: "Grade Calculator",
    difficulty: "Easy",
    category: "Functions",
    description: "Calculate average and letter grade from scores.",
    code: `# Grade calculator
def calculate_grade(scores):
    average = sum(scores) / len(scores)
    if average >= 90:
        return average, "A"
    elif average >= 80:
        return average, "B"
    else:
        return average, "C"

avg, grade = calculate_grade([85, 90, 78, 92])
print(f"Average: {avg}, Grade: {grade}")`,
  },
  {
    id: "sum-even-fibonacci",
    title: "Sum Even Fibonacci Numbers",
    difficulty: "Hard",
    category: "Recursion",
    description: "Sum all even Fibonacci numbers up to a limit.",
    code: `# Sum even Fibonacci numbers
total = 0
a, b = 1, 2

while b <= 100:
    if b % 2 == 0:
        total = total + b
    a, b = b, a + b

print(f"Sum of even Fibonaccis: {total}")`,
  },
];

export const DEFAULT_CODE = SAMPLE_CODES[0].code;
