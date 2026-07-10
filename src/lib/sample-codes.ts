export interface SampleCode {
  id: string;
  title: string;
  description: string;
  category: "recursion" | "algorithms" | "data-structures" | "oop" | "math";
  code: string;
}

export const SAMPLE_CODES: SampleCode[] = [
  {
    id: "fibonacci-memo",
    title: "Memoized Fibonacci",
    description:
      "Classic recursion + memoization. Watch how the cache prevents redundant calls — the second fib(n-2) call returns instantly from the cache.",
    category: "recursion",
    code: `# Use memoization to optimize the recursive Fibonacci implementation.
fibonacci_cache = {}

def memoized_fibonacci(n):
    # Return 1 for the first and second Fibonacci numbers (base case)
    if n <= 2:
        return 1

    # If the result is already cached, return it from the cache
    if n in fibonacci_cache:
        return fibonacci_cache[n]

    # Recursively calculate the Fibonacci number and store it in the cache
    fibonacci_cache[n] = memoized_fibonacci(n - 1) + memoized_fibonacci(n - 2)
    return fibonacci_cache[n]

result = memoized_fibonacci(6)
print(result)`,
  },
  {
    id: "fibonacci-naive",
    title: "Naive Recursive Fibonacci",
    description:
      "Same Fibonacci, but WITHOUT memoization. Notice the exponential blowup — fib(2) and fib(1) are recomputed many times.",
    category: "recursion",
    code: `# Naive recursive Fibonacci — no caching, exponential time.
def fib(n):
    if n <= 2:
        return 1
    return fib(n - 1) + fib(n - 2)

result = fib(6)
print(result)`,
  },
  {
    id: "bubble-sort",
    title: "Bubble Sort",
    description:
      "Watch the largest elements 'bubble up' to the end of the list on each pass. Variable swaps are highlighted in the inspector.",
    category: "algorithms",
    code: `# Bubble sort: swap adjacent out-of-order pairs until sorted.
def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        swapped = False
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break
    return arr

data = [5, 2, 9, 1, 7, 3]
sorted_data = bubble_sort(data)
print(sorted_data)`,
  },
  {
    id: "binary-search",
    title: "Binary Search",
    description:
      "Each iteration halves the search space. Watch 'lo' and 'hi' converge on the target.",
    category: "algorithms",
    code: `# Binary search on a sorted list.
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

data = [1, 3, 5, 7, 9, 11, 13, 15]
index = binary_search(data, 9)
print(index)`,
  },
  {
    id: "factorial",
    title: "Recursive Factorial",
    description:
      "Simple, clean recursion. Watch the call stack grow on the way down and shrink on the way back up.",
    category: "recursion",
    code: `# Recursive factorial.
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

result = factorial(5)
print(result)`,
  },
  {
    id: "stack-class",
    title: "Stack Class (OOP)",
    description:
      "Object-oriented stack with push/pop/peek. The Memory panel shows the internal list growing and shrinking.",
    category: "oop",
    code: `# A simple Stack class.
class Stack:
    def __init__(self):
        self.items = []

    def push(self, item):
        self.items.append(item)

    def pop(self):
        if self.is_empty():
            return None
        return self.items.pop()

    def is_empty(self):
        return len(self.items) == 0

    def peek(self):
        if self.is_empty():
            return None
        return self.items[-1]

s = Stack()
s.push(10)
s.push(20)
s.push(30)
top = s.peek()
popped = s.pop()
print(top, popped)`,
  },
  {
    id: "two-sum",
    title: "Two Sum (Hash Map)",
    description:
      "Classic interview problem. The hash map 'seen' fills up as we scan — a single pass for O(n) time.",
    category: "algorithms",
    code: `# Two Sum: find two numbers that add up to target.
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], i]
        seen[num] = i
    return []

result = two_sum([2, 7, 11, 15], 9)
print(result)`,
  },
  {
    id: "collatz",
    title: "Collatz Conjecture",
    description:
      "The famous 3n+1 problem. Numbers bounce up and down but always (apparently) reach 1.",
    category: "math",
    code: `# Collatz conjecture: every positive integer eventually reaches 1.
def collatz_steps(n):
    steps = 0
    sequence = [n]
    while n != 1:
        if n % 2 == 0:
            n = n // 2
        else:
            n = 3 * n + 1
        sequence.append(n)
        steps += 1
    return steps, sequence

count, seq = collatz_steps(7)
print("steps:", count)
print("sequence:", seq)`,
  },
];

export const DEFAULT_CODE = SAMPLE_CODES[0].code;
