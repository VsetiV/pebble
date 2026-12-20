/* Pebble: Python errors explained in Russian. PB.explain(err) → {title, text, raw, line} */
(function (PB) {
  const T = { str: 'строка', int: 'целое число', float: 'дробное число', list: 'список', dict: 'словарь', tuple: 'кортеж', set: 'множество', bool: 'логическое значение', NoneType: 'None (пустое значение)', function: 'функция', builtin_function_or_method: 'функция' };
  const tn = t => T[t] ? `${T[t]} (${t})` : t;
  const q = s => `«${s}»`;
  const rules = [
    // Syntax and indentation
    [/^(Syntax|Indentation|Tab)Error$/, /invalid character '(.)' \(U\+(201C|201D|2018|2019|00AB|00BB)\)/, m => ['Кавычки не те', `В коде стоят «красивые» кавычки ${m[1]}. Python понимает только прямые: " или '. Замени их.`]],
    [/^SyntaxError$/, /invalid character '(.+?)'/, m => ['Непонятный символ', `Символ ${m[1]} Python не знает. Возможно, это русская буква или знак из другой раскладки.`]],
    [/^SyntaxError$/, /expected ':'/, () => ['Нет двоеточия', 'После if, elif, else, for, while, def в конце строки нужно двоеточие «:».']],
    [/^SyntaxError$/, /unterminated (triple-quoted )?string/, () => ['Кавычка не закрыта', 'Текст в кавычках начался, но не закончился. Поставь закрывающую кавычку того же вида, что и открывающая.']],
    [/^SyntaxError$/, /'(.)' was never closed/, m => ['Скобка не закрыта', `Скобка ${q(m[1])} открыта, но не закрыта. Посчитай скобки: открывающих и закрывающих должно быть поровну.`]],
    [/^SyntaxError$/, /unmatched '(.)'/, m => ['Лишняя скобка', `Скобка ${q(m[1])} закрывает то, что не открывали. Убери её или добавь пару.`]],
    [/^SyntaxError$/, /closing parenthesis '(.)' does not match opening parenthesis '(.)'/, m => ['Скобки не совпадают', `Открыли ${q(m[2])}, а закрыли ${q(m[1])}. Скобки должны быть одного вида.`]],
    [/^SyntaxError$/, /Missing parentheses in call to '(\w+)'/, m => ['Нужны скобки', `${m[1]} — это функция, её вызывают со скобками: ${m[1]}(...)`]],
    [/^SyntaxError$/, /Perhaps you forgot a comma/, () => ['Не хватает запятой', 'Похоже, между значениями пропущена запятая. Например: print("a", "b").']],
    [/^SyntaxError$/, /cannot assign to (literal|expression|function call)/, () => ['Присваивание наоборот', 'Слева от «=» должно стоять имя переменной, справа — значение. Например: x = 5, а не 5 = x.']],
    [/^SyntaxError$/, /invalid syntax\. Maybe you meant '==' or ':=' instead of '='/, () => ['Нужно «==»', 'Чтобы сравнить, пиши «==». Один знак «=» кладёт значение в переменную.']],
    [/^SyntaxError$/, /'return' outside function/, () => ['return вне функции', 'return можно писать только внутри функции (под def с отступом).']],
    [/^SyntaxError$/, /'break' outside loop|'continue' not properly in loop/, () => ['Вне цикла', 'break и continue работают только внутри цикла for или while.']],
    [/^SyntaxError$/, /invalid decimal literal/, () => ['Число слиплось с буквами', 'Имя переменной не может начинаться с цифры, а между числом и словом нужен знак действия.']],
    [/^IndentationError$/, /expected an indented block after '?(\w+)'? statement on line (\d+)|expected an indented block/, m => ['Нужен отступ', `После строки с двоеточием${m[2] ? ' (строка ' + m[2] + ')' : ''} следующие строки пишут с отступом в 4 пробела.`]],
    [/^IndentationError$/, /unexpected indent/, () => ['Лишний отступ', 'Эта строка сдвинута вправо без причины. Отступ нужен только после строки с двоеточием.']],
    [/^(IndentationError|TabError)$/, /unindent does not match|inconsistent use of tabs/, () => ['Отступы не совпадают', 'Строки одного блока должны быть сдвинуты одинаково. Используй 4 пробела на каждый уровень.']],
    [/^SyntaxError$/, /./, () => ['Python не понял запись', 'В строке ошибка в записи: проверь кавычки, скобки, двоеточия и знаки.']],
    // Runtime
    [/^NameError$/, /name '(\w+)' is not defined(?:\. Did you mean: '(\w+)'\?)?/, m => [`Неизвестное имя ${q(m[1])}`, `Python не знает, что такое ${q(m[1])}.` + (m[2] ? ` Может быть, нужно ${q(m[2])}?` : ' Проверь написание. Если это текст, возьми его в кавычки. Если переменная, сначала дай ей значение.')]],
    [/^UnboundLocalError$/, /'(\w+)'/, m => ['Переменная ещё пустая', `Внутри функции ${q(m[1])} используется раньше, чем ей дали значение.`]],
    [/^TypeError$/, /can only concatenate str \(not "(\w+)"\) to str/, m => ['Текст + число не складываются', `Нельзя склеить строку и ${tn(m[1])}. Преврати число в текст через str(...) или выведи через запятую: print("Возраст:", age).`]],
    [/^TypeError$/, /unsupported operand type\(s\) for (.+?): '(\w+)' and '(\w+)'/, m => ['Разные типы', `Действие ${q(m[1])} нельзя сделать с ${tn(m[2])} и ${tn(m[3])}. Часто помогает int(...) — превратить текст из input() в число.`]],
    [/^TypeError$/, /'(\w+)' not supported between instances of '(\w+)' and '(\w+)'/, m => ['Нельзя сравнить', `Сравнение ${q(m[1])} между ${tn(m[2])} и ${tn(m[3])} не работает. Приведи их к одному типу.`]],
    [/^TypeError$/, /(\w+)\(\) missing (\d+) required positional arguments?: (.+)/, m => ['Не хватает значений', `Функции ${m[1]}() не передали: ${m[3]}. Добавь их в скобки при вызове.`]],
    [/^TypeError$/, /(\w+)\(\) takes (\d+) positional arguments? but (\d+) (?:was|were) given/, m => ['Лишние значения', `Функция ${m[1]}() ждёт ${m[2]}, а получила ${m[3]}.`]],
    [/^TypeError$/, /'(\w+)' object is not callable/, m => ['Это не функция', `${tn(m[1])} нельзя вызвать скобками. Возможно, переменная названа так же, как функцию (например, print = ...).`]],
    [/^TypeError$/, /'(\w+)' object is not subscriptable/, m => ['Нельзя взять по номеру', `У ${tn(m[1])} нет элементов, которые можно достать через [ ].`]],
    [/^TypeError$/, /'(\w+)' object is not iterable/, m => ['Нельзя перебрать', `${tn(m[1])} нельзя перебрать циклом for. Для чисел используй range(...).`]],
    [/^TypeError$/, /object of type '(\w+)' has no len\(\)/, m => ['Нет длины', `У ${tn(m[1])} нет длины, len() работает со строками, списками и словарями.`]],
    [/^TypeError$/, /'(\w+)' object does not support item assignment/, m => ['Нельзя изменить', `${tn(m[1])} нельзя менять по частям. Создай новое значение.`]],
    [/^TypeError$/, /(list|string|tuple) indices must be integers/, () => ['Номер должен быть числом', 'В квадратных скобках у списка или строки нужно целое число, например a[0].']],
    [/^ValueError$/, /invalid literal for int\(\) with base 10: (.+)/, m => ['Это не целое число', `int() не может превратить ${m[1]} в целое число. В тексте должны быть только цифры.`]],
    [/^ValueError$/, /could not convert string to float: (.+)/, m => ['Это не число', `float() не может превратить ${m[1]} в число. Дробную часть пишут через точку: 2.5.`]],
    [/^ValueError$/, /not enough values to unpack|too many values to unpack/, () => ['Не совпадает количество', 'Слева и справа от «=» разное число значений.']],
    [/^ZeroDivisionError$/, /./, () => ['Деление на ноль', 'На ноль делить нельзя. Проверь, что делитель не равен 0.']],
    [/^IndexError$/, /(list|string|tuple) index out of range/, m => ['Номер за пределами', `Такого номера в ${m[1] === 'string' ? 'строке' : 'списке'} нет. Нумерация идёт с 0, последний элемент — len(...) - 1.`]],
    [/^KeyError$/, /(.+)/, m => ['Нет такого ключа', `В словаре нет ключа ${m[1]}. Проверь написание или используй .get(...).`]],
    [/^AttributeError$/, /'(\w+)' object has no attribute '(\w+)'/, m => ['Нет такого метода', `У ${tn(m[1])} нет ${q(m[2])}. Проверь название.`]],
    [/^EOFError$/, /./, () => ['Программе нужен ввод', 'Программа вызвала input(), а вводить нечего. Добавь строку в поле «Ввод».']],
    [/^RecursionError$/, /./, () => ['Функция вызывает себя бесконечно', 'Функция вызывает саму себя без остановки. Нужен случай, когда она возвращает ответ без нового вызова.']],
    [/^FileNotFoundError$/, /'(.+?)'/, m => ['Файла нет', `Файл ${q(m[1])} не найден. Сначала создай его (open(..., "w")) или проверь имя.`]],
    [/^Timeout$/, /^/, () => ['Программа работает слишком долго', 'Скорее всего, цикл никогда не заканчивается. Проверь условие while и что переменная в нём меняется.']],
    [/^LoadError$/, /^/, () => ['Python не загрузился', 'Для первого запуска нужен интернет. Проверь соединение и попробуй ещё раз.']],
  ];
  PB.explain = function (err) {
    if (!err) return null;
    const raw = err.type === 'Timeout' || err.type === 'LoadError' ? '' : `${err.type}: ${err.msg}`;
    for (const [tr, mr, f] of rules) {
      if (!tr.test(err.type)) continue;
      const m = String(err.msg || '').match(mr);
      if (m) { const [title, text] = f(m); return { title, text, raw, line: err.line || null }; }
    }
    return { title: 'Ошибка ' + err.type, text: 'Программа остановилась с ошибкой. Посмотри на строку, где она случилась.', raw, line: err.line || null };
  };
})(window.PB = window.PB || {});
